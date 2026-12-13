// Live camera coaching. Runs a small pose model on the student's own device (MediaPipe, ~6 MB, cached),
// a few times a second. Nothing is uploaded and nothing here affects marks: it only helps keep the
// examination in view so it can be marked afterwards.

import type { PoseLandmarker } from "@mediapipe/tasks-vision";

export type CheckKey = "landscape" | "light" | "people" | "patient" | "hands" | "distance";
export type CheckState = "ok" | "warn" | "pending";
export interface Check { key: CheckKey; state: CheckState; label: string; tip: string }

let landmarker: Promise<PoseLandmarker> | null = null;

export function loadCoach(): Promise<PoseLandmarker> {
  landmarker ??= (async () => {
    const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks("/coach/wasm");
    const make = (delegate: "GPU" | "CPU") => PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: "/coach/pose_landmarker_lite.task", delegate },
      runningMode: "VIDEO",
      numPoses: 2,
      minPoseDetectionConfidence: 0.4,
      minPosePresenceConfidence: 0.4,
      minTrackingConfidence: 0.4,
    });
    return make("GPU").catch(() => make("CPU"));
  })();
  landmarker.catch(() => { landmarker = null; });
  return landmarker;
}

const SHOULDERS = [11, 12], WRISTS = [15, 16];
const inFrame = (p?: { x: number; y: number; visibility?: number }) => Boolean(p && (p.visibility ?? 1) > 0.5 && p.x > 0.01 && p.x < 0.99 && p.y > 0.01 && p.y < 0.99);

let lumaCanvas: HTMLCanvasElement | null = null;
function brightness(video: HTMLVideoElement): number {
  lumaCanvas ??= Object.assign(document.createElement("canvas"), { width: 32, height: 18 });
  const ctx = lumaCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 128;
  ctx.drawImage(video, 0, 0, 32, 18);
  const d = ctx.getImageData(0, 0, 32, 18).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  return sum / (d.length / 4);
}

/** One look at the current frame. */
export function assess(lm: PoseLandmarker | null, video: HTMLVideoElement, now: number): Check[] {
  const landscape = video.videoWidth >= video.videoHeight;
  const light = brightness(video);
  const checks: Check[] = [
    { key: "landscape", state: landscape ? "ok" : "warn", label: "Phone sideways", tip: "Turn your phone sideways so the whole couch fits." },
    { key: "light", state: light > 55 ? "ok" : "warn", label: "Enough light", tip: "It's too dark. Turn on a light or face a window." },
  ];
  if (!lm) {
    for (const [key, label] of [["people", "You and the patient in view"], ["patient", "Patient's chest in frame"], ["hands", "Hands visible"]] as const) {
      checks.push({ key, state: "pending", label, tip: "" });
    }
    return checks;
  }
  const res = lm.detectForVideo(video, now);
  const poses = res.landmarks ?? [];
  const torsos = poses.filter((p) => SHOULDERS.every((i) => inFrame(p[i])));
  const wrists = poses.flatMap((p) => WRISTS.map((i) => p[i])).filter(inFrame).length;
  const widest = Math.max(0, ...torsos.map((p) => Math.abs(p[11].x - p[12].x)));
  checks.push(
    { key: "people", state: poses.length >= 2 ? "ok" : "warn", label: "You and the patient in view",
      tip: poses.length === 0 ? "No one is in view yet. Point the phone at the couch." : "Only one person is in view. Make sure you're both in shot." },
    { key: "patient", state: torsos.length >= 1 ? "ok" : "warn", label: "Patient's chest in frame", tip: "The patient's shoulders and chest need to be in frame." },
    { key: "hands", state: wrists >= Math.min(3, poses.length * 2) && wrists > 0 ? "ok" : "warn", label: "Hands visible", tip: "Some hands are out of view. Stand so the camera can see them." },
    { key: "distance", state: widest < 0.45 ? "ok" : "warn", label: "Far enough away", tip: "Too close. Move the phone back so you both fit." },
  );
  return checks;
}
