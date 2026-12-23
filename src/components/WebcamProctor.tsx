"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, Loader2 } from "lucide-react";

export interface ProctorViolationEvent {
  timestamp: string;
  type: "NO_FACE_DETECTED" | "MULTIPLE_FACES";
  detail: string;
}

interface WebcamProctorProps {
  active: boolean;
  strikeCount: number;
  maxStrikes?: number;
  onViolation: (event: ProctorViolationEvent) => void;
  onCameraReady?: (ready: boolean) => void;
}

const LOCAL_WASM = "/mediapipe/wasm";
const LOCAL_MODEL = "/mediapipe/blaze_face_short_range.tflite";
const CDN_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm";
const CDN_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

const CHECK_INTERVAL_MS = 1200;
const ANOMALY_DEBOUNCE_COUNT = 3;
const VIOLATION_COOLDOWN_MS = 5000;

export function WebcamProctor({
  active,
  strikeCount,
  maxStrikes = 3,
  onViolation,
  onCameraReady,
}: WebcamProctorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<{
    detectForVideo: (video: HTMLVideoElement, ts: number) => { detections: unknown[] };
    close: () => void;
  } | null>(null);

  const onViolationRef = useRef(onViolation);
  const onCameraReadyRef = useRef(onCameraReady);
  onViolationRef.current = onViolation;
  onCameraReadyRef.current = onCameraReady;

  const [status, setStatus] = useState<
    "initializing" | "verified" | "warning" | "unavailable"
  >("initializing");
  const [statusText, setStatusText] = useState("Initializing Edge ML detector...");
  const [delegateUsed, setDelegateUsed] = useState<string>("");

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let consecutiveAnomalies = 0;
    let lastStrikeAt = 0;

    async function stopAll() {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
      if (detectorRef.current) {
        try {
          detectorRef.current.close();
        } catch {
          // ignore close errors
        }
        detectorRef.current = null;
      }
    }

    async function init() {
      setStatus("initializing");
      setStatusText("Requesting camera access...");

      // 1. Start webcam stream (purely local, never uploaded)
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: "user" },
          audio: false,
        });
      } catch {
        if (!cancelled) {
          setStatus("unavailable");
          setStatusText("Camera unavailable / denied — tab & clipboard proctoring active.");
          onCameraReadyRef.current?.(false);
        }
        return;
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      onCameraReadyRef.current?.(true);

      // 2. Initialize MediaPipe FaceDetector: Local -> CDN, GPU -> CPU
      setStatusText("Loading on-device FaceDetector...");
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const { FaceDetector, FilesetResolver } = vision;

        const sources: Array<{ wasm: string; model: string; label: string }> = [
          { wasm: LOCAL_WASM, model: LOCAL_MODEL, label: "local" },
          { wasm: CDN_WASM, model: CDN_MODEL, label: "cdn" },
        ];

        let created: {
          detectForVideo: (video: HTMLVideoElement, ts: number) => { detections: unknown[] };
          close: () => void;
        } | null = null;

        outer: for (const src of sources) {
          try {
            const fileset = await FilesetResolver.forVisionTasks(src.wasm);
            for (const delegate of ["GPU", "CPU"] as const) {
              try {
                created = await FaceDetector.createFromOptions(fileset, {
                  baseOptions: {
                    modelAssetPath: src.model,
                    delegate,
                  },
                  runningMode: "VIDEO",
                  minDetectionConfidence: 0.5,
                });
                if (!cancelled) {
                  setDelegateUsed(`${delegate} · ${src.label}`);
                }
                break outer;
              } catch {
                // try next delegate
              }
            }
          } catch {
            // try next source
          }
        }

        if (!created) {
          if (!cancelled) {
            setStatus("unavailable");
            setStatusText("FaceDetector unavailable — browser integrity guards remain active.");
          }
          return;
        }

        if (cancelled) {
          created.close();
          return;
        }

        detectorRef.current = created;
        setStatus("verified");
        setStatusText("Face verified (on-device)");

        // 3. Throttled 1.2s loop with 3-check debounce and 5s cooldown
        intervalId = setInterval(() => {
          const video = videoRef.current;
          const detector = detectorRef.current;
          if (!video || !detector || video.readyState < 2) return;

          try {
            const result = detector.detectForVideo(video, performance.now());
            const faceCount = result.detections?.length ?? 0;

            if (faceCount === 1) {
              consecutiveAnomalies = 0;
              setStatus("verified");
              setStatusText("Face verified (on-device)");
              return;
            }

            consecutiveAnomalies += 1;
            const kind: "NO_FACE_DETECTED" | "MULTIPLE_FACES" =
              faceCount === 0 ? "NO_FACE_DETECTED" : "MULTIPLE_FACES";

            setStatus("warning");
            setStatusText(
              kind === "NO_FACE_DETECTED"
                ? `No face detected (${consecutiveAnomalies}/${ANOMALY_DEBOUNCE_COUNT})`
                : `Multiple faces detected (${faceCount})`
            );

            const now = Date.now();
            if (
              consecutiveAnomalies >= ANOMALY_DEBOUNCE_COUNT &&
              now - lastStrikeAt >= VIOLATION_COOLDOWN_MS
            ) {
              lastStrikeAt = now;
              consecutiveAnomalies = 0;
              onViolationRef.current({
                timestamp: new Date(now).toISOString(),
                type: kind,
                detail:
                  kind === "NO_FACE_DETECTED"
                    ? "On-device FaceDetector observed zero faces across 3 consecutive checks (~3.6s)."
                    : `On-device FaceDetector observed ${faceCount} faces across 3 consecutive checks (~3.6s).`,
              });
            }
          } catch {
            // ignore transient frame errors
          }
        }, CHECK_INTERVAL_MS);
      } catch {
        if (!cancelled) {
          setStatus("unavailable");
          setStatusText("Edge ML module failed to load — browser guards remain active.");
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
      void stopAll();
    };
  }, [active]);

  const badgeTone =
    strikeCount > 0
      ? "bg-red-900/90 border-red-400 text-red-100"
      : status === "verified"
        ? "bg-emerald-900/90 border-emerald-400 text-emerald-100"
        : status === "warning"
          ? "bg-amber-900/90 border-amber-400 text-amber-100"
          : "bg-slate-800/90 border-slate-500 text-slate-200";

  return (
    <div className="bg-[#0b2545] border border-slate-600 rounded-lg overflow-hidden shadow-lg w-full max-w-[260px]">
      <div className="relative bg-black aspect-4/3 flex items-center justify-center">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`w-full h-full object-cover scale-x-[-1] ${
            status === "unavailable" ? "hidden" : "block"
          }`}
        />
        {status === "unavailable" && (
          <div className="text-slate-400 flex flex-col items-center gap-1 p-3 text-center">
            <CameraOff className="w-6 h-6" />
            <span className="text-[10px]">No Video Stream</span>
          </div>
        )}
        <div
          className={`absolute top-2 left-2 right-2 px-2 py-1 rounded border text-[10px] font-bold flex items-center justify-between gap-1 ${badgeTone}`}
        >
          <span className="inline-flex items-center gap-1 truncate">
            {status === "initializing" ? (
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
            ) : status === "verified" ? (
              <CheckCircle2 className="w-3 h-3 shrink-0" />
            ) : status === "warning" ? (
              <AlertTriangle className="w-3 h-3 shrink-0" />
            ) : (
              <Camera className="w-3 h-3 shrink-0" />
            )}
            <span className="truncate">
              {strikeCount > 0 ? `Strike ${strikeCount}/${maxStrikes}` : status.toUpperCase()}
            </span>
          </span>
          {delegateUsed && (
            <span className="text-[9px] opacity-80 shrink-0">{delegateUsed}</span>
          )}
        </div>
      </div>
      <div className="px-2.5 py-1.5 text-[10px] text-slate-200 leading-tight bg-[#07192f]">
        <p className="truncate">{statusText}</p>
        <p className="text-[9px] text-cyan-300 mt-0.5">
          Zero frames uploaded · 100% on-device
        </p>
      </div>
    </div>
  );
}
