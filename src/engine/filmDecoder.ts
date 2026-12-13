import { STORY_ASSETS } from '../data/catalog';

export type ClipKey = 'A' | 'B' | 'C';

export const FPS = 25;
export const CLIP_FRAMES: Record<ClipKey, number> = {
  A: 106,
  B: 106,
  C: 106,
};

const WORKER_SOURCE = `
importScripts('${STORY_ASSETS.mp4boxUrl}');

const W = 1600;
const H = 900;
const FPS = 25;

let offscreen = null;
let ctx = null;

function ensureCanvas() {
  if (!offscreen) {
    offscreen = new OffscreenCanvas(W, H);
    ctx = offscreen.getContext('2d', { alpha: false });
  }
}

function getDescription(mp4file, trackId) {
  const trak = mp4file.getTrackById(trackId);
  if (!trak || !trak.mdia || !trak.mdia.minf || !trak.mdia.minf.stbl || !trak.mdia.minf.stbl.stsd) {
    return undefined;
  }
  for (const entry of trak.mdia.minf.stbl.stsd.entries) {
    const box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
    if (box) {
      const stream = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
      box.write(stream);
      return new Uint8Array(stream.buffer, 8);
    }
  }
  return undefined;
}

async function decodeClip(key, url) {
  try {
    ensureCanvas();
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = await res.arrayBuffer();
    buf.fileStart = 0;

    const mp4file = MP4Box.createFile();
    const frameQueue = [];
    let draining = false;
    let decoderDone = false;
    let resolveAll = null;
    const allDonePromise = new Promise((r) => { resolveAll = r; });

    async function drainQueue() {
      if (draining) return;
      draining = true;
      while (frameQueue.length > 0) {
        const frame = frameQueue.shift();
        const i = Math.max(0, Math.round((frame.timestamp / 1e6) * FPS));
        try {
          ctx.drawImage(frame, 0, 0, W, H);
        } finally {
          frame.close();
        }
        try {
          const blob = await offscreen.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
          self.postMessage({ type: 'frame', key, i, blob });
        } catch (err) {
          // Skip individual blob failure safely
        }
      }
      draining = false;
      if (decoderDone && frameQueue.length === 0 && resolveAll) {
        resolveAll();
      }
    }

    let decoder = null;
    let trackId = null;

    const demuxDone = new Promise((resolve, reject) => {
      mp4file.onError = (e) => reject(new Error(String(e)));
      mp4file.onReady = (info) => {
        const track = info.videoTracks[0];
        if (!track) {
          reject(new Error('No video track'));
          return;
        }
        trackId = track.id;
        const description = getDescription(mp4file, track.id);
        decoder = new VideoDecoder({
          output(frame) {
            frameQueue.push(frame);
            drainQueue();
          },
          error(e) {
            reject(e);
          },
        });
        const config = {
          codec: track.codec,
          codedWidth: track.video ? track.video.width : 1920,
          codedHeight: track.video ? track.video.height : 1080,
        };
        if (description) {
          config.description = description;
        }
        decoder.configure(config);
        mp4file.setExtractionOptions(track.id, null, { nbSamples: 500 });
        mp4file.start();
      };

      mp4file.onSamples = (id, user, samples) => {
        if (!decoder || id !== trackId) return;
        for (const s of samples) {
          const timestamp = Math.round((s.cts * 1e6) / s.timescale);
          const duration = Math.round((s.duration * 1e6) / s.timescale);
          const chunk = new EncodedVideoChunk({
            type: s.is_sync ? 'key' : 'delta',
            timestamp,
            duration,
            data: s.data,
          });
          decoder.decode(chunk);
        }
      };

      mp4file.appendBuffer(buf);
      mp4file.flush();
      // Give synchronous extraction a microtask to finish feeding samples
      setTimeout(() => resolve(), 50);
    });

    await demuxDone;
    if (decoder) {
      await decoder.flush();
      decoder.close();
    }
    decoderDone = true;
    if (!draining && frameQueue.length === 0) {
      if (resolveAll) resolveAll();
    }
    await allDonePromise;
    self.postMessage({ type: 'done', key });
  } catch (err) {
    self.postMessage({ type: 'error', key, message: err && err.message ? err.message : String(err) });
  }
}

self.onmessage = async (ev) => {
  const { key, url } = ev.data;
  await decodeClip(key, url);
};
`;

const LRU_MAX = 60;

export class FilmDecoder {
  private blobs: Record<ClipKey, Map<number, Blob>> = {
    A: new Map(),
    B: new Map(),
    C: new Map(),
  };

  private bitmaps = new Map<string, ImageBitmap>();
  private decodingBitmaps = new Set<string>();
  private worker: Worker | null = null;
  private workerUrl: string | null = null;
  private readyListeners: Record<ClipKey, Array<() => void>> = {
    A: [],
    B: [],
    C: [],
  };
  private clipDone: Record<ClipKey, boolean> = { A: false, B: false, C: false };
  private clipFailed: Record<ClipKey, boolean> = { A: false, B: false, C: false };
  private onFrameCallback: ((key: ClipKey, i: number) => void) | null = null;

  // Fallback HTMLVideoElements if WebCodecs is unavailable
  private fallbackVideos: Partial<Record<ClipKey, HTMLVideoElement>> = {};
  public usingFallback = false;

  constructor(onFrame?: (key: ClipKey, i: number) => void) {
    this.onFrameCallback = onFrame || null;
    const supportsWebCodecs =
      typeof window !== 'undefined' &&
      'VideoDecoder' in window &&
      'OffscreenCanvas' in window &&
      typeof Worker !== 'undefined';

    if (supportsWebCodecs) {
      try {
        const blob = new Blob([WORKER_SOURCE], { type: 'application/javascript' });
        this.workerUrl = URL.createObjectURL(blob);
        this.worker = new Worker(this.workerUrl);
        this.worker.onmessage = this.handleWorkerMessage;
        this.worker.onerror = () => {
          this.activateFallback();
        };
      } catch {
        this.activateFallback();
      }
    } else {
      this.activateFallback();
    }
  }

  private activateFallback() {
    if (this.usingFallback) return;
    this.usingFallback = true;
    const urls: Record<ClipKey, string> = {
      A: STORY_ASSETS.clipA,
      B: STORY_ASSETS.clipB,
      C: STORY_ASSETS.clipC,
    };
    (['A', 'B', 'C'] as ClipKey[]).forEach((k) => {
      const v = document.createElement('video');
      v.crossOrigin = 'anonymous';
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.src = urls[k];
      v.load();
      this.fallbackVideos[k] = v;
      v.addEventListener(
        'loadeddata',
        () => {
          this.clipDone[k] = true;
          this.flushListeners(k);
        },
        { once: true }
      );
    });
  }

  private handleWorkerMessage = (ev: MessageEvent) => {
    const data = ev.data;
    if (!data) return;
    const key = data.key as ClipKey;

    if (data.type === 'frame') {
      this.blobs[key].set(data.i, data.blob);
      // Warm up key boundary frames immediately for instant seam blending
      if (data.i === 0 || data.i === 104 || data.i === 105 || (key === 'C' && data.i === 82)) {
        this.ensureBitmap(key, data.i);
      }
      if (this.onFrameCallback) {
        this.onFrameCallback(key, data.i);
      }
    } else if (data.type === 'done') {
      this.clipDone[key] = true;
      this.flushListeners(key);
    } else if (data.type === 'error') {
      this.clipFailed[key] = true;
      this.activateFallback();
      this.flushListeners(key);
    }
  };

  private flushListeners(key: ClipKey) {
    const list = this.readyListeners[key];
    this.readyListeners[key] = [];
    list.forEach((fn) => fn());
  }

  public startDecode(key: ClipKey, timeoutMs = 15000): Promise<void> {
    if (this.clipDone[key]) return Promise.resolve();

    const urls: Record<ClipKey, string> = {
      A: STORY_ASSETS.clipA,
      B: STORY_ASSETS.clipB,
      C: STORY_ASSETS.clipC,
    };

    if (this.worker && !this.usingFallback) {
      this.worker.postMessage({ key, url: urls[key] });
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      this.readyListeners[key].push(done);
      window.setTimeout(done, timeoutMs);
    });
  }

  public getFrameCount(key: ClipKey): number {
    return this.blobs[key].size;
  }

  public hasAnyFrame(key: ClipKey): boolean {
    if (this.usingFallback) {
      const v = this.fallbackVideos[key];
      return Boolean(v && v.readyState >= 2);
    }
    return this.blobs[key].size > 0;
  }

  private cacheKey(key: ClipKey, i: number): string {
    return `${key}:${i}`;
  }

  private touchLru(ck: string, bmp: ImageBitmap) {
    this.bitmaps.delete(ck);
    this.bitmaps.set(ck, bmp);
    while (this.bitmaps.size > LRU_MAX) {
      const oldestKey = this.bitmaps.keys().next().value;
      if (!oldestKey) break;
      const oldestBmp = this.bitmaps.get(oldestKey);
      this.bitmaps.delete(oldestKey);
      if (oldestBmp) {
        try {
          oldestBmp.close();
        } catch {
          // ignore
        }
      }
    }
  }

  private ensureBitmap(key: ClipKey, i: number) {
    const ck = this.cacheKey(key, i);
    if (this.bitmaps.has(ck) || this.decodingBitmaps.has(ck)) return;
    const blob = this.blobs[key].get(i);
    if (!blob) return;

    this.decodingBitmaps.add(ck);
    createImageBitmap(blob)
      .then((bmp) => {
        this.decodingBitmaps.delete(ck);
        this.touchLru(ck, bmp);
      })
      .catch(() => {
        this.decodingBitmaps.delete(ck);
      });
  }

  public prefetch(key: ClipKey, centerIndex: number, direction: number) {
    if (this.usingFallback) return;
    const behind = 3;
    const ahead = 8;
    const start = direction >= 0 ? centerIndex - behind : centerIndex - ahead;
    const end = direction >= 0 ? centerIndex + ahead : centerIndex + behind;
    const maxFrame = CLIP_FRAMES[key] - 1;
    for (let idx = Math.max(0, start); idx <= Math.min(maxFrame, end); idx++) {
      this.ensureBitmap(key, idx);
    }
  }

  public getDrawable(
    key: ClipKey,
    index: number,
    timeSec?: number
  ): ImageBitmap | HTMLVideoElement | null {
    if (this.usingFallback) {
      const v = this.fallbackVideos[key];
      if (!v || v.readyState < 2) return null;
      if (typeof timeSec === 'number' && Math.abs(v.currentTime - timeSec) > 0.04) {
        try {
          v.currentTime = Math.max(0, Math.min(v.duration || 4.24, timeSec));
        } catch {
          // ignore seek race
        }
      }
      return v;
    }

    const clamped = Math.max(0, Math.min(CLIP_FRAMES[key] - 1, index));
    const exactKey = this.cacheKey(key, clamped);
    const exact = this.bitmaps.get(exactKey);
    if (exact) {
      this.touchLru(exactKey, exact);
      return exact;
    }

    // Request decoding of exact frame
    this.ensureBitmap(key, clamped);

    // Return nearest decoded frame before it (never a blank frame)
    for (let j = clamped - 1; j >= 0; j--) {
      const prevKey = this.cacheKey(key, j);
      const prev = this.bitmaps.get(prevKey);
      if (prev) {
        this.touchLru(prevKey, prev);
        return prev;
      }
      if (this.blobs[key].has(j)) {
        this.ensureBitmap(key, j);
      }
    }

    // If nothing before is cached yet, check slightly ahead
    for (let j = clamped + 1; j < CLIP_FRAMES[key]; j++) {
      const nextKey = this.cacheKey(key, j);
      const next = this.bitmaps.get(nextKey);
      if (next) return next;
    }

    return null;
  }

  public destroy() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (this.workerUrl) {
      URL.revokeObjectURL(this.workerUrl);
      this.workerUrl = null;
    }
    this.bitmaps.forEach((bmp) => {
      try {
        bmp.close();
      } catch {
        // ignore
      }
    });
    this.bitmaps.clear();
    Object.values(this.fallbackVideos).forEach((v) => {
      if (v) {
        v.pause();
        v.removeAttribute('src');
        v.load();
      }
    });
    this.fallbackVideos = {};
  }
}
