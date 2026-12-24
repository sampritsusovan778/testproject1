"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CameraOff, CheckCircle2, Loader2 } from "lucide-react";

export interface ProctorViolationEvent {
  timestamp: string;
  type: "NO_FACE_DETECTED" | "MULTIPLE_FACES";
  detail: string;
}

interface DetectionBox {
  boundingBox?: {
    originX: number;
    originY: number;
    width: number;
    height: number;
  };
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<{
    detectForVideo: (video: HTMLVideoElement, ts: number) => { detections: DetectionBox[] };
    close: () => void;
  } | null>(null);

  const onViolationRef = useRef(onViolation);
  const onCameraReadyRef = useRef(onCameraReady);
  onViolationRef.current = onViolation;
  onCameraReadyRef.current = onCameraReady;

  const [status, setStatus] = useState<
    "initializing" | "one_face" | "no_face" | "multiple_faces" | "unavailable"
  >("initializing");
  const [anomalyCount, setAnomalyCount] = useState(0);
  const [delegateUsed, setDelegateUsed] = useState<string>("");

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let consecutiveAnomalies = 0;
    let lastStrikeAt = 0;

    function clearOverlay() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function drawBoxes(video: HTMLVideoElement, detections: DetectionBox[], isValid: boolean) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const vw = video.videoWidth || 320;
      const vh = video.videoHeight || 240;
      if (canvas.width !== vw || canvas.height !== vh) {
        canvas.width = vw;
        canvas.height = vh;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, vw, vh);

      const strokeColor = isValid ? "#22c55e" : "#ef4444";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3;

      for (const det of detections) {
        const box = det.boundingBox;
        if (!box) continue;
        // Mirror X coordinate to stay aligned with scale-x-[-1] video
        const mirroredX = vw - box.originX - box.width;
        ctx.strokeRect(mirroredX, box.originY, box.width, box.height);
        ctx.fillStyle = isValid ? "rgba(34, 197, 94, 0.12)" : "rgba(239, 68, 68, 0.15)";
        ctx.fillRect(mirroredX, box.originY, box.width, box.height);
      }
    }

    async function stopAll() {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      clearOverlay();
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
          // ignore
        }
        detectorRef.current = null;
      }
    }

    async function init() {
      setStatus("initializing");

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: "user" },
          audio: false,
        });
      } catch {
        if (!cancelled) {
          setStatus("unavailable");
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

      try {
        const vision = await import("@mediapipe/tasks-vision");
        const { FaceDetector, FilesetResolver } = vision;

        const sources: Array<{ wasm: string; model: string; label: string }> = [
          { wasm: LOCAL_WASM, model: LOCAL_MODEL, label: "Local" },
          { wasm: CDN_WASM, model: CDN_MODEL, label: "CDN" },
        ];

        let created: {
          detectForVideo: (video: HTMLVideoElement, ts: number) => { detections: DetectionBox[] };
          close: () => void;
        } | null = null;

        outer: for (const src of sources) {
          try {
            const fileset = await FilesetResolver.forVisionTasks(src.wasm);
            for (const delegate of ["GPU", "CPU"] as const) {
              try {
                created = (await FaceDetector.createFromOptions(fileset, {
                  baseOptions: {
                    modelAssetPath: src.model,
                    delegate,
                  },
                  runningMode: "VIDEO",
                  minDetectionConfidence: 0.5,
                })) as unknown as {
                  detectForVideo: (
                    video: HTMLVideoElement,
                    ts: number
                  ) => { detections: DetectionBox[] };
                  close: () => void;
                };
                if (!cancelled) setDelegateUsed(`${delegate} • ${src.label}`);
                break outer;
              } catch {
                // cascade GPU -> CPU
              }
            }
          } catch {
            // cascade Local -> CDN
          }
        }

        if (!created) {
          if (!cancelled) setStatus("unavailable");
          return;
        }

        if (cancelled) {
          created.close();
          return;
        }

        detectorRef.current = created;
        setStatus("one_face");

        intervalId = setInterval(() => {
          const video = videoRef.current;
          const detector = detectorRef.current;
          if (!video || !detector || video.readyState < 2) return;

          try {
            const result = detector.detectForVideo(video, performance.now());
            const detections = result.detections ?? [];
            const faceCount = detections.length;

            if (faceCount === 1) {
              consecutiveAnomalies = 0;
              setAnomalyCount(0);
              setStatus("one_face");
              drawBoxes(video, detections, true);
              return;
            }

            consecutiveAnomalies += 1;
            setAnomalyCount(consecutiveAnomalies);
            drawBoxes(video, detections, false);

            const kind: "NO_FACE_DETECTED" | "MULTIPLE_FACES" =
              faceCount === 0 ? "NO_FACE_DETECTED" : "MULTIPLE_FACES";
            setStatus(faceCount === 0 ? "no_face" : "multiple_faces");

            const now = Date.now();
            if (
              consecutiveAnomalies >= ANOMALY_DEBOUNCE_COUNT &&
              now - lastStrikeAt >= VIOLATION_COOLDOWN_MS
            ) {
              lastStrikeAt = now;
              consecutiveAnomalies = 0;
              setAnomalyCount(0);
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
        if (!cancelled) setStatus("unavailable");
      }
    }

    void init();

    return () => {
      cancelled = true;
      void stopAll();
    };
  }, [active]);

  if (!active) return null;

  const pillConfig = (() => {
    if (status === "initializing") {
      return {
        tone: "bg-slate-800/90 border-white/20 text-slate-100",
        label: "Initializing...",
        icon: Loader2,
        spin: true,
      };
    }
    if (status === "one_face") {
      return {
        tone: "bg-emerald-600/90 border-emerald-300/60 text-white",
        label: "1 Face Detected",
        icon: CheckCircle2,
        spin: false,
      };
    }
    if (status === "no_face") {
      return {
        tone:
          anomalyCount >= 2 || strikeCount > 0
            ? "bg-red-600/90 border-red-300/60 text-white"
            : "bg-amber-600/90 border-amber-300/60 text-white",
        label: `No Face (${Math.max(1, anomalyCount)}/3)`,
        icon: AlertTriangle,
        spin: false,
      };
    }
    if (status === "multiple_faces") {
      return {
        tone: "bg-red-600/90 border-red-300/60 text-white",
        label: "Multiple Faces",
        icon: AlertTriangle,
        spin: false,
      };
    }
    return {
      tone: "bg-slate-800/90 border-slate-500 text-slate-200",
      label: "Camera Unavailable",
      icon: CameraOff,
      spin: false,
    };
  })();

  const StatusIcon = pillConfig.icon;

  return (
    <div
      className="fixed bottom-4 right-4 z-40 w-[264px] bg-slate-950/85 backdrop-blur-md border border-white/15 rounded-2xl shadow-2xl overflow-hidden text-white"
      aria-live="polite"
    >
      <div className="relative bg-black aspect-4/3 flex items-center justify-center">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`w-full h-full object-cover scale-x-[-1] ${
            status === "unavailable" ? "hidden" : "block"
          }`}
        />
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full pointer-events-none ${
            status === "unavailable" ? "hidden" : "block"
          }`}
        />
        {status === "unavailable" && (
          <div className="text-slate-400 flex flex-col items-center gap-1 p-4 text-center">
            <CameraOff className="w-6 h-6" />
            <span className="text-[10px]">Tab &amp; clipboard guards active</span>
          </div>
        )}

        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold shadow-xs ${pillConfig.tone}`}
          >
            <StatusIcon className={`w-3 h-3 shrink-0 ${pillConfig.spin ? "animate-spin" : ""}`} />
            {pillConfig.label}
          </span>
          {strikeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold tabular-nums">
              {strikeCount}/{maxStrikes}
            </span>
          )}
        </div>
      </div>

      <div className="px-3 py-2 flex items-center justify-between gap-2 text-[10px] text-slate-300 border-t border-white/10">
        <span className="font-semibold text-emerald-300 truncate">
          On-device Edge ML • 0 frames uploaded
        </span>
        {delegateUsed && (
          <span className="text-[9px] text-slate-400 shrink-0">{delegateUsed}</span>
        )}
      </div>
    </div>
  );
}
