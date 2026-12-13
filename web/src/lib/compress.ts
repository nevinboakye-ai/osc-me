// Browser-side video shrinking so recordings fit the storage upload limit.
// Runs entirely on the student's device (WebCodecs via mediabunny); nothing is sent anywhere until upload.
// The AI watches at low resolution anyway, so 540p at a modest bitrate loses nothing for marking.

export const TARGET_HEIGHT = 540;

/** Bits per second for the video track so the whole file lands under `limitBytes`, with headroom. */
export function videoBitrateFor(durationSec: number, limitBytes: number, audioBps = 64_000): number {
  const usable = limitBytes * 0.88 * 8; // container overhead and rate-control drift
  const v = usable / Math.max(1, durationSec) - audioBps;
  return Math.round(Math.min(1_400_000, Math.max(180_000, v)));
}

export async function canCompress(): Promise<boolean> {
  if (typeof window === "undefined" || !("VideoEncoder" in window) || !("VideoDecoder" in window)) return false;
  const { canEncodeVideo } = await import("mediabunny");
  return canEncodeVideo("avc", { width: 960, height: 540, bitrate: 600_000 }).catch(() => false);
}

export async function compressVideo(
  file: Blob,
  limitBytes: number,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  const mb = await import("mediabunny");
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  const duration = await input.computeDuration();
  const target = new mb.BufferTarget();
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target });

  const conversion = await mb.Conversion.init({
    input,
    output,
    video: (track) => ({
      codec: "avc",
      // Only shrink; never upscale. Keep the aspect ratio.
      ...(track.displayHeight > TARGET_HEIGHT ? { height: TARGET_HEIGHT } : {}),
      frameRate: 24,
      // Leave room for the audio track, which is usually copied as it is (phone audio is up to ~160 kbps).
      quality: new mb.Quality({ bitrate: videoBitrateFor(duration, limitBytes, 160_000) }),
      forceTranscode: true,
    }),
    // Audio (needed for communication marks) is copied when the container allows, otherwise re-encoded by mediabunny.
  });
  if (!conversion.isValid) throw new Error("This video format can't be converted in this browser.");
  conversion.onProgress = (p) => onProgress(Math.min(1, p));
  signal?.addEventListener("abort", () => void conversion.cancel());
  await conversion.execute();
  if (!target.buffer) throw new Error("Conversion produced no output.");
  return new Blob([target.buffer], { type: "video/mp4" });
}
