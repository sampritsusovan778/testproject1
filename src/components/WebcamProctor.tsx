"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, CameraOff, ShieldCheck } from "lucide-react";

export interface ViolationLogEntry {
  timestamp: string;
  type:
    | "TAB_SWITCH"
    | "WINDOW_BLUR"
    | "COPY_PASTE_ATTEMPT"
    | "NO_FACE_DETECTED"
    | "MULTIPLE_FACES"
    | "CAMERA_UNAVAILABLE";
  detail: string;
}

interface WebcamProctorProps {
  enabled: boolean;
  requireWebcam: boolean;
  active: boolean;
  maxViolations?: number;
  onViolation: (entry: ViolationLogEntry) => void;
  onAutoSubmit?: (reason: string) => void;
}

type DetectionEngine = "mediapipe" | "native-face" | "fallback" | "initializing" | "off";

interface DetectedFaceLike {
  boundingBox?: unknown;
}

interface NativeFaceDetectorLike {
  detect: (input: HTMLVideoElement) => Promise<DetectedFaceLike[]>;
}

const BENIGN_MEDIAPIPE_INFO_PATTERNS = [
  /^INFO:\s*Created TensorFlow Lite XNNPACK delegate/i,
  /^INFO:\s*Initialized TensorFlow Lite/i,
  /^I\d{4}\s+.*gl_context/i,
];

function isBenignMediaPipeInfo(args: unknown[]): boolean {
  const first = args[0];
  if (typeof first !== "string") return false;
  return BENIGN_MEDIAPIPE_INFO_PATTERNS.some((re) => re.test(first));
}

function runWithFilteredMediaPipeLogs<T>(fn: () => T): T {
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (isBenignMediaPipeInfo(args)) {
      console.debug(...args);
      return;
    }
    originalError(...args);
  };
  try {
    return fn();
  } finally {
    console.error = originalError;
  }
}

async function runAsyncWithFilteredMediaPipeLogs<T>(fn: () => Promise<T>): Promise<T> {
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (isBenignMediaPipeInfo(args)) {
      console.debug(...args);
      return;
    }
    originalError(...args);
  };
  try {
    return await fn();
  } finally {
    console.error = originalError;
  }
}

/**
 * Privacy-first client-side proctor.
 * Zero video frames or images are ever uploaded to the server.
 * Only lightweight violation event metadata is emitted in memory.
 */
export function WebcamProctor({
  enabled,
  requireWebcam,
  active,
  maxViolations = 3,
  onViolation,
  onAutoSubmit,
}: WebcamProctorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const violationCountRef = useRef(0);
  const autoSubmittedRef = useRef(false);
  const noFaceStreakRef = useRef(0);
  const multiFaceStreakRef = useRef(0);

  const [cameraState, setCameraState] = useState<"idle" | "ready" | "unavailable">("idle");
  const [engine, setEngine] = useState<DetectionEngine>(enabled ? "initializing" : "off");
  const [faceCount, setFaceCount] = useState<number | null>(null);
  const [violationCount, setViolationCount] = useState(0);
  const [lastWarning, setLastWarning] = useState<string | null>(null);

  function recordViolation(type: ViolationLogEntry["type"], detail: string, countsTowardAuto = true) {
    const entry: ViolationLogEntry = {
      timestamp: new Date().toISOString(),
      type,
      detail,
    };
    setLastWarning(detail);
    onViolation(entry);

    if (countsTowardAuto) {
      violationCountRef.current += 1;
      setViolationCount(violationCountRef.current);
      if (
        violationCountRef.current >= maxViolations &&
        !autoSubmittedRef.current &&
        onAutoSubmit
      ) {
        autoSubmittedRef.current = true;
        onAutoSubmit(`Exceeded integrity threshold (${maxViolations}/${maxViolations}).`);
      }
    }
  }

  // Browser visibility, blur, and clipboard guards
  useEffect(() => {
    if (!enabled || !active) return;

    function handleVisibility() {
      if (document.hidden) {
        recordViolation("TAB_SWITCH", "Browser tab switched away from assessment window.");
      }
    }

    function handleBlur() {
      recordViolation("WINDOW_BLUR", "Assessment window lost focus.", false);
    }

    function handleCopyPaste(e: ClipboardEvent) {
      e.preventDefault();
      recordViolation(
        "COPY_PASTE_ATTEMPT",
        `Clipboard ${e.type} shortcut blocked during proctored session.`,
        false
      );
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("copy", handleCopyPaste);
    document.addEventListener("paste", handleCopyPaste);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("copy", handleCopyPaste);
      document.removeEventListener("paste", handleCopyPaste);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, active, maxViolations]);

  // Client-side webcam + face detection (zero uploads)
  useEffect(() => {
    if (!enabled || !active || !requireWebcam) {
      setEngine(enabled ? "off" : "off");
      return;
    }

    let cancelled = false;
    let intervalId: number | null = null;
    let nativeDetector: NativeFaceDetectorLike | null = null;
    let mpDetector: { detectForVideo?: (v: HTMLVideoElement, t: number) => { detections?: unknown[] } } | null = null;

    async function start() {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraState("unavailable");
        setEngine("fallback");
        recordViolation(
          "CAMERA_UNAVAILABLE",
          "Browser does not support webcam capture; continuing with tab/focus proctoring.",
          false
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState("ready");

        // Try native FaceDetector API first (Chromium browsers, zero network)
        const win = window as unknown as {
          FaceDetector?: new (opts: { maxDetectedFaces?: number; fastMode?: boolean }) => NativeFaceDetectorLike;
        };
        if (win.FaceDetector) {
          nativeDetector = new win.FaceDetector({ maxDetectedFaces: 3, fastMode: true });
          setEngine("native-face");
        } else {
          // Optional runtime dynamic MediaPipe load (fails gracefully offline/CSP-blocked)
          try {
            const dynamicImport = new Function("url", "return import(url)") as (
              url: string
            ) => Promise<{
              FilesetResolver: { forVisionTasks: (base: string) => Promise<unknown> };
              FaceDetector: {
                createFromOptions: (
                  vision: unknown,
                  opts: Record<string, unknown>
                ) => Promise<{ detectForVideo: (v: HTMLVideoElement, t: number) => { detections?: unknown[] } }>;
              };
            }>;
            const visionMod = await dynamicImport(
              "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs"
            );
            const vision = await visionMod.FilesetResolver.forVisionTasks(
              "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm"
            );
            mpDetector = await runAsyncWithFilteredMediaPipeLogs(() =>
              visionMod.FaceDetector.createFromOptions(vision, {
                baseOptions: {
                  modelAssetPath:
                    "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
                },
                runningMode: "VIDEO",
              })
            );
            if (!cancelled) setEngine("mediapipe");
          } catch {
            if (!cancelled) setEngine("fallback");
          }
        }

        // Run detection locally every 2.5 seconds
        intervalId = window.setInterval(async () => {
          if (cancelled || !videoRef.current || videoRef.current.readyState < 2) return;
          try {
            let detected: number | null = null;
            if (mpDetector?.detectForVideo) {
              const videoEl = videoRef.current;
              const res = runWithFilteredMediaPipeLogs(() =>
                mpDetector!.detectForVideo!(videoEl, performance.now())
              );
              detected = res?.detections?.length ?? 0;
            } else if (nativeDetector) {
              const faces = await nativeDetector.detect(videoRef.current);
              detected = faces.length;
            }

            if (detected !== null && !cancelled) {
              setFaceCount(detected);
              if (detected === 0) {
                noFaceStreakRef.current += 1;
                multiFaceStreakRef.current = 0;
                if (noFaceStreakRef.current === 3) {
                  recordViolation(
                    "NO_FACE_DETECTED",
                    "No face detected in local webcam feed for ~7.5 seconds."
                  );
                }
              } else if (detected > 1) {
                multiFaceStreakRef.current += 1;
                noFaceStreakRef.current = 0;
                if (multiFaceStreakRef.current === 2) {
                  recordViolation(
                    "MULTIPLE_FACES",
                    `Multiple faces (${detected}) detected simultaneously in frame.`
                  );
                }
              } else {
                noFaceStreakRef.current = 0;
                multiFaceStreakRef.current = 0;
              }
            }
          } catch {
            // Keep proctoring non-fatal on transient detection errors
          }
        }, 2500);
      } catch {
        if (!cancelled) {
          setCameraState("unavailable");
          setEngine("fallback");
          recordViolation(
            "CAMERA_UNAVAILABLE",
            "Webcam permission denied or unavailable; tab/focus proctoring remains active.",
            false
          );
        }
      }
    }

    void start();

    return () => {
      cancelled = true;
      if (intervalId !== null) window.clearInterval(intervalId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, active, requireWebcam]);

  if (!enabled) {
    return (
      <div className="bg-elevated border border-edge rounded-md p-3 text-xs text-ink-secondary flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-ink-muted shrink-0" />
        <span>Proctoring is disabled for this assessment.</span>
      </div>
    );
  }

  return (
    <div className="bg-surface border border-edge rounded-md p-4 space-y-3 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-accent" />
          <span className="text-xs font-bold uppercase tracking-wider text-ink">
            Edge Integrity Proctor
          </span>
        </div>
        <span
          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
            violationCount >= maxViolations
              ? "bg-status-err-bg text-status-err-fg border-status-err-border"
              : violationCount > 0
                ? "bg-status-warn-bg text-status-warn-fg border-status-warn-border"
                : "bg-status-ok-bg text-status-ok-fg border-status-ok-border"
          }`}
        >
          Flags: {violationCount}/{maxViolations}
        </span>
      </div>

      {requireWebcam && (
        <div className="relative rounded-md overflow-hidden bg-[#0e1110] aspect-[4/3] border border-edge-strong flex items-center justify-center">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`w-full h-full object-cover scale-x-[-1] ${
              cameraState === "ready" ? "block" : "hidden"
            }`}
          />
          {cameraState !== "ready" && (
            <div className="text-center p-3 text-ink-inverse/80 space-y-1">
              {cameraState === "unavailable" ? (
                <>
                  <CameraOff className="w-6 h-6 mx-auto text-[#c9a44c]" />
                  <p className="text-[11px] font-semibold">Camera Unavailable</p>
                  <p className="text-[10px] text-ink-muted">
                    Tab &amp; clipboard checks active
                  </p>
                </>
              ) : (
                <>
                  <Camera className="w-6 h-6 mx-auto text-[#6fd3a7] animate-pulse" />
                  <p className="text-[11px]">Initializing local camera…</p>
                </>
              )}
            </div>
          )}
          {cameraState === "ready" && (
            <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between text-[10px] font-semibold">
              <span className="px-1.5 py-0.5 rounded bg-black/70 text-[#6fd3a7]">
                LOCAL ONLY · NO UPLOADS
              </span>
              {faceCount !== null && (
                <span
                  className={`px-1.5 py-0.5 rounded bg-black/70 ${
                    faceCount === 1 ? "text-[#6fd3a7]" : "text-[#c9a44c]"
                  }`}
                >
                  Faces: {faceCount}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      <p className="text-[11px] text-ink-muted leading-snug">
        Engine:{" "}
        <span className="font-mono font-semibold text-ink-secondary">
          {engine === "mediapipe"
            ? "MediaPipe On-Device"
            : engine === "native-face"
              ? "Browser FaceDetector"
              : engine === "fallback"
                ? "Tab/Focus Fallback"
                : engine === "initializing"
                  ? "Starting…"
                  : "Standby"}
        </span>
        . Zero video frames leave your browser.
      </p>

      {lastWarning && (
        <div className="flex items-start gap-1.5 p-2 rounded bg-status-warn-bg border border-status-warn-border text-[11px] text-status-warn-fg">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-gold" />
          <span>{lastWarning}</span>
        </div>
      )}
    </div>
  );
}
