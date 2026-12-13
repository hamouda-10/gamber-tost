import React, { useEffect, useRef, useState } from 'react';
import {
  LAYER_LABELS,
  PLINTH_TAGS,
  STORY_ASSETS,
  type MenuProduct,
  MENU_PRODUCTS,
} from '../data/catalog';
import { FilmDecoder, FPS, type ClipKey } from '../engine/filmDecoder';

interface ScrollStoryProps {
  onOrderNow: () => void;
  onSelectPlinthProduct: (product: MenuProduct) => void;
  onScrollProgressChange?: (s: number, scrolledPastStory: boolean) => void;
  scrollToProgressRef: React.MutableRefObject<((targetS: number, durationSec?: number) => void) | null>;
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function ArrowLeftSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 22 12"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 6H2M7 1L2 6l5 5" />
    </svg>
  );
}

export const ScrollStory: React.FC<ScrollStoryProps> = ({
  onOrderNow,
  onSelectPlinthProduct,
  onScrollProgressChange,
  scrollToProgressRef,
}) => {
  const storyRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const plateRef = useRef<HTMLImageElement | null>(null);

  // Direct DOM refs for zero-jank 60fps scroll updates
  const s1aRef = useRef<HTMLDivElement | null>(null);
  const s1bRef = useRef<HTMLDivElement | null>(null);
  const s2tRef = useRef<HTMLDivElement | null>(null);
  const arrowsRef = useRef<HTMLDivElement | null>(null);
  const dashWrapRef = useRef<HTMLDivElement | null>(null);
  const s3tRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lineRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tagRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [activeDash, setActiveDash] = useState<number>(0);
  const [isMobile, setIsMobile] = useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth <= 820 : false
  );

  const activeDashRef = useRef<number>(0);
  const scrolledPastRef = useRef<boolean>(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d', { alpha: true }) : null;
    if (!canvas || !ctx) return;

    // 1. Load start still (shown until clip A has frames)
    const startImg = new Image();
    startImg.crossOrigin = 'anonymous';
    let startImgReady = false;
    startImg.onload = () => {
      startImgReady = true;
    };
    startImg.src = STORY_ASSETS.startStill;

    // 2. Initialize FilmDecoder
    const decoder = new FilmDecoder();
    let introStartMs: number | null = null;
    let introDone = prefersReduced;

    // 3. Reveal Section 1 elements after document.fonts.ready
    const revealEls = Array.from(
      document.querySelectorAll<HTMLElement>('.story-reveal')
    );

    const forceShowReveals = () => {
      revealEls.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    };

    if (prefersReduced) {
      forceShowReveals();
    } else {
      revealEls.forEach((el) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(16px)';
      });

      const failsafeTimer = window.setTimeout(forceShowReveals, 2600);
      const fontsReady =
        document.fonts && document.fonts.ready
          ? document.fonts.ready
          : Promise.resolve();

      fontsReady.then(() => {
        revealEls.forEach((el, idx) => {
          if (typeof el.animate === 'function') {
            el.animate(
              [
                { opacity: 0, transform: 'translateY(16px)' },
                { opacity: 1, transform: 'none' },
              ],
              {
                duration: 1000,
                delay: 150 + 80 * idx,
                easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
                fill: 'forwards',
              }
            );
          } else {
            el.style.opacity = '1';
            el.style.transform = 'none';
          }
        });
      });

      // Clean up failsafe on unmount via closure
      const origCleanupFailsafe = () => window.clearTimeout(failsafeTimer);
      (window as unknown as Record<string, () => void>).__ebFailsafe = origCleanupFailsafe;
    }

    // 4. Decode Clip A first (15s timeout), then start intro clock and decode B & C
    let destroyed = false;
    decoder.startDecode('A', 15000).then(() => {
      if (destroyed) return;
      if (!introDone && introStartMs === null) {
        introStartMs = performance.now();
      }
      decoder.startDecode('B', 25000);
      decoder.startDecode('C', 25000);
    });

    // Also start intro once first frames arrive if Clip A takes > 1.5s
    const earlyIntroTimer = window.setTimeout(() => {
      if (!destroyed && !introDone && introStartMs === null && decoder.hasAnyFrame('A')) {
        introStartMs = performance.now();
      }
    }, 1500);

    // 5. Initialize Lenis 1.1.13 smooth scrolling if available
    interface LenisInstance {
      raf: (time: number) => void;
      scrollTo: (target: number | HTMLElement | string, opts?: { duration?: number }) => void;
      destroy: () => void;
    }
    let lenis: LenisInstance | null = null;
    const initLenis = () => {
      const WinLenis = (window as unknown as {
        Lenis?: new (opts: Record<string, unknown>) => LenisInstance;
      }).Lenis;
      if (WinLenis && !prefersReduced && !lenis) {
        try {
          lenis = new WinLenis({
            duration: 1.35,
            easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
          });
        } catch {
          lenis = null;
        }
      }
    };
    initLenis();
    const lenisPoll = window.setTimeout(initLenis, 400);

    // Viewport & canvas sizing
    let W = window.innerWidth;
    let H = stageRef.current ? stageRef.current.clientHeight : window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let mobile = W <= 820;

    const resize = () => {
      W = window.innerWidth;
      H = stageRef.current ? stageRef.current.clientHeight : window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      mobile = W <= 820;
      setIsMobile(mobile);

      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;

      if (storyRef.current) {
        const mult = mobile ? 5.2 : 6;
        storyRef.current.style.height = `${Math.round(H * (1 + mult))}px`;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    // Expose smooth scroll to progress s (used by arrows & nav)
    scrollToProgressRef.current = (targetS: number, durationSec = 1.2) => {
      const mult = mobile ? 5.2 : 6;
      const targetY = targetS * (mult * H);
      if (lenis) {
        lenis.scrollTo(targetY, { duration: durationSec });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    };

    // Helper: draw one source (ImageBitmap | HTMLImageElement | HTMLVideoElement) + top stretch
    const drawSourceWithTopStretch = (
      src: CanvasImageSource,
      srcW: number,
      srcH: number,
      x: number,
      y: number,
      w: number,
      h: number,
      alpha: number,
      withTopStretch: boolean
    ) => {
      if (alpha <= 0.001) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(src, 0, 0, srcW, srcH, x, y, w, h);
      if (withTopStretch && y > 0) {
        const stripH = Math.max(1, (2 / 900) * srcH);
        ctx.drawImage(src, 0, 0, srcW, stripH, x, 0, w, y + 1);
      }
      ctx.restore();
    };

    const getSourceDims = (src: ImageBitmap | HTMLVideoElement | HTMLImageElement) => {
      if (src instanceof HTMLVideoElement) {
        return { sw: src.videoWidth || 1920, sh: src.videoHeight || 1080 };
      }
      if (src instanceof HTMLImageElement) {
        return { sw: src.naturalWidth || 1920, sh: src.naturalHeight || 1080 };
      }
      return { sw: src.width || 1600, sh: src.height || 900 };
    };

    let lastS = 0;
    let scrollDir = 1;
    let rafId = 0;

    const setVisOpacity = (el: HTMLElement | null, opacity: number) => {
      if (!el) return;
      const o = clamp(opacity, 0, 1);
      el.style.opacity = o.toFixed(4);
      el.style.visibility = o <= 0.002 ? 'hidden' : 'visible';
    };

    const renderFrame = (now: number) => {
      if (lenis) {
        lenis.raf(now);
      }

      const mult = mobile ? 5.2 : 6;
      const storyLen = Math.max(1, mult * H);
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const s = clamp(scrollY / storyLen, 0, 1);

      if (Math.abs(s - lastS) > 0.00005) {
        scrollDir = s >= lastS ? 1 : -1;
        lastS = s;
      }

      if (s > 0.001 && !introDone) {
        introDone = true;
      }

      const pastStory = scrollY > storyLen + H * 0.4;
      if (pastStory !== scrolledPastRef.current) {
        scrolledPastRef.current = pastStory;
        onScrollProgressChange?.(s, pastStory);
      }

      const nextDash = s < 0.08 ? 0 : 1;
      if (nextDash !== activeDashRef.current) {
        activeDashRef.current = nextDash;
        setActiveDash(nextDash);
      }

      const u = mobile ? 1 : Math.min(W / 1440, H / 810);

      // 1. Determine film clip and time from s (or intro clock)
      let clipKey: ClipKey = 'A';
      let clipTime = 0;

      if (s === 0) {
        clipKey = 'A';
        if (introDone) {
          clipTime = 4.24;
        } else if (introStartMs !== null) {
          const elapsed = (now - introStartMs) / 1000;
          clipTime = Math.min(elapsed, 4.24);
          if (elapsed >= 4.2) {
            introDone = true;
            clipTime = 4.24;
          }
        } else {
          clipTime = 0;
        }
      } else if (s <= 0.3) {
        clipKey = 'B';
        clipTime = lerp(0, 2.0, seg(s, 0, 0.3));
      } else if (s <= 0.4) {
        clipKey = 'B';
        clipTime = lerp(2.0, 4.2, easeOutCubic(seg(s, 0.3, 0.4)));
      } else if (s <= 0.55) {
        clipKey = 'B';
        clipTime = 4.2;
      } else if (s <= 0.75) {
        clipKey = 'C';
        clipTime = lerp(0, 3.3, seg(s, 0.55, 0.75));
      } else {
        clipKey = 'C';
        clipTime = 3.3;
      }

      const frameFloat = clamp(clipTime * FPS, 0, 105);
      const frameIdx = Math.floor(frameFloat);
      const nextFrameIdx = Math.min(105, frameIdx + 1);
      const frac = frameFloat - frameIdx;

      decoder.prefetch(clipKey, frameIdx, scrollDir);

      // 2. Compute film placement rectangle
      const k2 = easeInOutCubic(seg(s, 0.02, 0.14));
      let fw: number;
      let fh: number;
      let fx: number;
      let fy: number;

      if (!mobile) {
        fw = lerp(1394, 1477, k2) * u;
        fh = fw * (9 / 16);
        fy = H / 2 + lerp(-431, -374, k2) * u;
        fx = W / 2 + lerp(4, -16, k2) * u - lerp(0.492, 0.48, k2) * fw;
      } else {
        fw = 2.2 * W;
        fh = fw * (9 / 16);
        const cx = lerp(0.5 * W, 0.385 * W, k2);
        const cy = lerp(0.5 * H, 0.53 * H, k2);
        fx = cx - 0.485 * fw;
        fy = cy - 0.5 * fh;
      }

      // 3. Compute Plate placement & opacity
      let plateW: number;
      let plateH: number;
      let plateLeft: number;
      let plateTop: number;

      if (!mobile) {
        plateW = 1440 * u;
        plateH = 810 * u;
        plateLeft = W / 2 - 720 * u;
        plateTop = H / 2 - 405 * u;
      } else {
        plateW = 1.04 * W;
        plateH = plateW * (9 / 16);
        plateLeft = (W - plateW) / 2;
        const copyBottom = s3tRef.current
          ? s3tRef.current.offsetTop + s3tRef.current.offsetHeight
          : 260;
        const topBound = copyBottom + 24;
        const bottomBound = H - 70;
        plateTop = topBound + Math.max(0, (bottomBound - topBound - plateH) / 2);
      }

      const plateOpacity = smoothstep(seg(s, 0.765, 0.845));
      if (plateRef.current) {
        plateRef.current.style.width = `${plateW}px`;
        plateRef.current.style.height = `${plateH}px`;
        plateRef.current.style.left = `${plateLeft}px`;
        plateRef.current.style.top = `${plateTop}px`;
        setVisOpacity(plateRef.current, plateOpacity);
      }

      // 4. Draw Canvas
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const land = easeInOutCubic(seg(s, 0.75, 0.85));

      const primarySrc =
        decoder.getDrawable(clipKey, frameIdx, clipTime) ||
        (clipKey === 'A' && startImgReady ? startImg : null) ||
        (startImgReady ? startImg : null);
      const nextSrc =
        !decoder.usingFallback && frac > 0.01
          ? decoder.getDrawable(clipKey, nextFrameIdx)
          : null;

      if (land > 0.0001) {
        // LANDING MODE: transparent canvas + elliptical destination-in cutout on TRUFFLE plinth
        ctx.clearRect(0, 0, W, H);

        const startCx = fx + 0.493 * fw;
        const startCy = fy + 0.53 * fh;
        const k = (0.151 * plateW) / (0.346 * fw);
        const targetCx = plateLeft + 0.4155 * plateW;
        const targetCy = plateTop + 0.808 * plateH - (0.833 - 0.53) * fh * k;

        const sc = lerp(1, k, land);
        const curCx = lerp(startCx, targetCx, land);
        const curCy = lerp(startCy, targetCy, land);

        const drawW = fw * sc;
        const drawH = fh * sc;
        const drawX = curCx - 0.493 * drawW;
        const drawY = curCy - 0.53 * drawH;

        if (primarySrc) {
          const { sw, sh } = getSourceDims(primarySrc);
          drawSourceWithTopStretch(primarySrc, sw, sh, drawX, drawY, drawW, drawH, 1, false);
        }

        // Elliptical radial mask shrinking from 3x to 1x as mask = clamp(land * 3) goes 0 -> 1
        const maskT = clamp(land * 3, 0, 1);
        const multRadius = lerp(3, 1, maskT);
        const rx = 0.2 * drawW * multRadius;
        const ry = 0.36 * drawH * multRadius;

        ctx.save();
        ctx.globalCompositeOperation = 'destination-in';
        ctx.translate(curCx, curCy);
        ctx.scale(Math.max(1, rx), Math.max(1, ry));
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.8, 'rgba(255,255,255,1)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(-50, -50, 100, 100);
        ctx.restore();
      } else {
        // NORMAL FILM MODE
        ctx.fillStyle = '#110E09';
        ctx.fillRect(0, 0, W, H);

        if (primarySrc) {
          const { sw, sh } = getSourceDims(primarySrc);
          drawSourceWithTopStretch(primarySrc, sw, sh, fx, fy, fw, fh, 1, true);
        }

        if (nextSrc && nextSrc !== primarySrc && frac > 0.01) {
          const { sw, sh } = getSourceDims(nextSrc);
          drawSourceWithTopStretch(nextSrc, sw, sh, fx, fy, fw, fh, frac, true);
        }

        // Seam dissolve (first 0.5s of B draws A's last frame; first 0.5s of C draws B's 4.2s frame)
        if (clipKey === 'B' && clipTime < 0.5) {
          const seamAlpha = 1 - smoothstep(clipTime / 0.5);
          const seamSrc = decoder.getDrawable('A', 105, 4.24);
          if (seamSrc) {
            const { sw, sh } = getSourceDims(seamSrc);
            drawSourceWithTopStretch(seamSrc, sw, sh, fx, fy, fw, fh, seamAlpha, true);
          }
        } else if (clipKey === 'C' && clipTime < 0.5) {
          const seamAlpha = 1 - smoothstep(clipTime / 0.5);
          const seamSrc = decoder.getDrawable('B', 105, 4.2);
          if (seamSrc) {
            const { sw, sh } = getSourceDims(seamSrc);
            drawSourceWithTopStretch(seamSrc, sw, sh, fx, fy, fw, fh, seamAlpha, true);
          }
        }

        // Side & bottom feather (top edge NOT feathered)
        const feather = Math.max(40, 0.04 * fw);

        // Left outside fill + feather
        if (fx > 0) {
          ctx.fillStyle = '#110E09';
          ctx.fillRect(0, 0, fx + 1, H);
        }
        const leftGrad = ctx.createLinearGradient(fx, 0, fx + feather, 0);
        leftGrad.addColorStop(0, '#110E09');
        leftGrad.addColorStop(1, 'rgba(17, 14, 9, 0)');
        ctx.fillStyle = leftGrad;
        ctx.fillRect(fx, 0, feather, H);

        // Right outside fill + feather
        const rightEdge = fx + fw;
        if (rightEdge < W) {
          ctx.fillStyle = '#110E09';
          ctx.fillRect(rightEdge - 1, 0, W - rightEdge + 2, H);
        }
        const rightGrad = ctx.createLinearGradient(rightEdge, 0, rightEdge - feather, 0);
        rightGrad.addColorStop(0, '#110E09');
        rightGrad.addColorStop(1, 'rgba(17, 14, 9, 0)');
        ctx.fillStyle = rightGrad;
        ctx.fillRect(rightEdge - feather, 0, feather, H);

        // Bottom outside fill + feather
        const bottomEdge = fy + fh;
        if (bottomEdge < H) {
          ctx.fillStyle = '#110E09';
          ctx.fillRect(0, bottomEdge - 1, W, H - bottomEdge + 2);
        }
        const bottomGrad = ctx.createLinearGradient(0, bottomEdge, 0, bottomEdge - feather);
        bottomGrad.addColorStop(0, '#110E09');
        bottomGrad.addColorStop(1, 'rgba(17, 14, 9, 0)');
        ctx.fillStyle = bottomGrad;
        ctx.fillRect(0, bottomEdge - feather, W, feather);
      }

      ctx.restore();

      // 5. Update UI Overlays per Section 9 timing
      // Section 1 blocks
      const s1Op = 1 - smoothstep(seg(s, 0.02, 0.085));
      const s1Drift = seg(s, 0, 0.1) * 60 * u;
      if (s1aRef.current) {
        setVisOpacity(s1aRef.current, s1Op);
        s1aRef.current.style.transform = `translate3d(0, ${-s1Drift}px, 0)`;
      }
      if (s1bRef.current) {
        setVisOpacity(s1bRef.current, s1Op);
        s1bRef.current.style.transform = `translate3d(0, ${-s1Drift}px, 0)`;
      }

      // Section 2 Title
      const s2InOp = smoothstep(seg(s, 0.06, 0.12));
      const s2InY = (1 - easeOutCubic(seg(s, 0.06, 0.13))) * 26 * u;
      const s2OutOp = 1 - smoothstep(seg(s, 0.6, 0.72));
      const s2OutY = easeInOutCubic(seg(s, 0.6, 0.72)) * 0.28 * H;
      if (s2tRef.current) {
        setVisOpacity(s2tRef.current, s2InOp * s2OutOp);
        s2tRef.current.style.transform = `translate3d(-50%, ${s2InY - s2OutY}px, 0)`;
      }

      // Section 2 Layer Labels (i = 0..3)
      const labelOut = 1 - smoothstep(seg(s, 0.555, 0.585));
      LAYER_LABELS.forEach((lbl, idx) => {
        const rowEl = labelRefs.current[idx];
        const lineEl = lineRefs.current[idx];
        if (!rowEl || !lineEl) return;

        const tIn = seg(s, 0.36 + 0.012 * idx, 0.4 + 0.012 * idx);
        const op = smoothstep(tIn) * labelOut;
        const lineScale = lerp(0.2, 1, easeOutCubic(tIn));

        if (!mobile) {
          const lineStartX = W / 2 + (lbl.desktopX - 720) * u;
          const lineEndX = W / 2 + 240 * u;
          const rowY = H / 2 + (lbl.desktopY - 405) * u;
          rowEl.style.left = `${lineStartX}px`;
          rowEl.style.top = `${rowY}px`;
          lineEl.style.width = `${Math.max(12, lineEndX - lineStartX)}px`;
        } else {
          const lineStartX = fx + lbl.mobileFx * fw + 7;
          const lineEndX = 0.655 * W;
          const rowY = fy + lbl.mobileFy * fh;
          rowEl.style.left = `${lineStartX}px`;
          rowEl.style.top = `${rowY}px`;
          lineEl.style.width = `${Math.max(10, lineEndX - lineStartX)}px`;
        }

        lineEl.style.transform = `scaleX(${lineScale.toFixed(4)})`;
        setVisOpacity(rowEl, op);
      });

      // Section 2 Arrows
      const arrowsOp =
        smoothstep(seg(s, 0.1, 0.14)) * (1 - smoothstep(seg(s, 0.58, 0.66)));
      setVisOpacity(arrowsRef.current, mobile ? 0 : arrowsOp);

      // Slider Dashes
      const dashOp = 1 - smoothstep(seg(s, 0.68, 0.76));
      setVisOpacity(dashWrapRef.current, dashOp);

      // Section 3 Copy
      const s3T = seg(s, 0.8, 0.88);
      const s3Op = smoothstep(s3T);
      const s3Rise = (1 - easeOutCubic(s3T)) * 30 * u;
      if (s3tRef.current) {
        setVisOpacity(s3tRef.current, s3Op);
        s3tRef.current.style.transform = `translate3d(0, ${s3Rise}px, 0)`;
      }

      // Section 3 Plinth Tags (i = 0..5)
      PLINTH_TAGS.forEach((tag, idx) => {
        const tagEl = tagRefs.current[idx];
        if (!tagEl) return;
        const tTag = seg(s, 0.83 + 0.01 * idx, 0.89 + 0.01 * idx);
        const tagOp = smoothstep(tTag);
        const tagRise = (1 - easeOutCubic(tTag)) * 10;
        const tx = plateLeft + tag.x * plateW;
        const ty = plateTop + tag.y * plateH;
        tagEl.style.left = `${tx}px`;
        tagEl.style.top = `${ty}px`;
        tagEl.style.transform = `translate3d(-50%, calc(-50% + ${tagRise}px), 0)`;
        setVisOpacity(tagEl, tagOp);
      });

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(earlyIntroTimer);
      window.clearTimeout(lenisPoll);
      window.removeEventListener('resize', resize);
      const clearFailsafe = (window as unknown as Record<string, (() => void) | undefined>)
        .__ebFailsafe;
      if (clearFailsafe) clearFailsafe();
      if (lenis) lenis.destroy();
      decoder.destroy();
      scrollToProgressRef.current = null;
    };
  }, [onScrollProgressChange, scrollToProgressRef]);

  const handleTagClick = (productId: string) => {
    const product = MENU_PRODUCTS.find((p) => p.id === productId);
    if (product) onSelectPlinthProduct(product);
  };

  return (
    <section
      id="story"
      ref={storyRef}
      className="relative w-full bg-[#110E09]"
      style={{ height: isMobile ? '620svh' : '700svh' }}
    >
      <div
        id="stage"
        ref={stageRef}
        dir="ltr"
        className="sticky top-0 w-full h-[100svh] overflow-hidden bg-[#110E09]"
      >
        {/* Layer 1: Section 3 Line-Up Plate */}
        <img
          id="plate"
          ref={plateRef}
          src={STORY_ASSETS.lineupPlate}
          alt="تشكيلة جمر وخبز من ستة أنواع سماش برجر على قواعد حجرية"
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          className="absolute pointer-events-none select-none object-cover"
          style={{ opacity: 0, visibility: 'hidden' }}
        />

        {/* Layer 2: Pre-rendered Film Canvas */}
        <canvas
          id="cv"
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />

        {/* Layer 3A: Section 1 Copy (#u1) */}
        <div id="u1" className="absolute inset-0 pointer-events-none z-10">
          {/* Primary Hero Block (Right column on desktop for natural RTL reading; top-right on mobile) */}
          <div
            id="s1a"
            ref={s1aRef}
            dir="rtl"
            className="absolute text-right"
            style={
              isMobile
                ? { right: '22px', left: '22px', top: '84px' }
                : {
                    left: 'calc(50% + (968 - 720) * var(--u))',
                    top: 'calc(50% + (195 - 405) * var(--u))',
                    width: 'calc(400 * var(--u))',
                  }
            }
          >
            <div
              className="story-eb story-reveal"
              style={{
                fontSize: isMobile ? '12px' : 'calc(16.5 * var(--u))',
              }}
            >
              الفصل الأول — البرجر
            </div>

            <h1
              className="story-h story-reveal"
              style={{
                marginTop: isMobile ? '10px' : 'calc(22 * var(--u))',
                fontSize: isMobile
                  ? 'clamp(30px, 7.6vw, 48px)'
                  : 'calc(54 * var(--u))',
                lineHeight: isMobile ? 1.24 : 1.26,
              }}
            >
              برجر،
              <br />
              يُبنى طبقةً
              <br />
              تلو الأخرى.
            </h1>

            {!isMobile && (
              <div
                className="story-reveal pointer-events-auto"
                style={{ marginTop: 'calc(26 * var(--u))' }}
              >
                <button
                  type="button"
                  onClick={onOrderNow}
                  className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#E3B23C] text-[#E3B23C] hover:bg-[#E3B23C] hover:text-[#17130F] font-cairo font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    height: 'calc(54 * var(--u))',
                    paddingInline: 'calc(30 * var(--u))',
                    gap: 'calc(18 * var(--u))',
                    fontSize: 'calc(15.5 * var(--u))',
                  }}
                >
                  <span>اطلب الآن</span>
                  <ArrowLeftSvg className="w-[calc(22*var(--u))] h-[calc(12*var(--u))]" />
                </button>
              </div>
            )}
          </div>

          {/* Secondary Copy Block (Left column on desktop; bottom-right with CTA on mobile) */}
          <div
            id="s1b"
            ref={s1bRef}
            dir="rtl"
            className="absolute text-right"
            style={
              isMobile
                ? { right: '22px', bottom: '72px', maxWidth: '330px' }
                : {
                    left: 'calc(50% + (74 - 720) * var(--u))',
                    top: 'calc(50% + (242 - 405) * var(--u))',
                    width: 'calc(390 * var(--u))',
                  }
            }
          >
            {!isMobile && (
              <h2
                className="story-h story-reveal"
                style={{
                  fontSize: 'calc(52 * var(--u))',
                  lineHeight: 1.24,
                }}
              >
                مكبوسٌ
                <br />
                على الطلب.
              </h2>
            )}

            <p
              className="story-p story-reveal"
              style={{
                marginTop: isMobile ? 0 : 'calc(20 * var(--u))',
                fontSize: isMobile
                  ? 'clamp(14.5px, 3.6vw, 18px)'
                  : 'calc(21 * var(--u))',
                lineHeight: isMobile ? 1.55 : 1.58,
              }}
            >
              لحم بقري طازج، مكوّنات حقيقية،
              <br />
              مرتّبة بعناية ومكبوسة على الصاج
              <br />
              الساخن لأقصى نكهة في كلّ قضمة.
            </p>

            {isMobile && (
              <div className="story-reveal pointer-events-auto mt-4">
                <button
                  type="button"
                  onClick={onOrderNow}
                  className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#E3B23C] text-[#E3B23C] hover:bg-[#E3B23C] hover:text-[#17130F] font-cairo font-semibold transition-colors cursor-pointer h-[42px] px-5 gap-3 text-[13px] whitespace-nowrap"
                >
                  <span>اطلب الآن</span>
                  <ArrowLeftSvg className="w-4 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Layer 3B: Section 2 Copy + Leader Labels + Arrows (#u2) */}
        <div id="u2" className="absolute inset-0 pointer-events-none z-10">
          {/* Section 2 Centred Title */}
          <div
            id="s2t"
            ref={s2tRef}
            dir="rtl"
            className="absolute left-1/2 text-center whitespace-nowrap"
            style={{
              top: isMobile ? '84px' : 'calc(50% + (52 - 405) * var(--u))',
              opacity: 0,
              visibility: 'hidden',
            }}
          >
            <div
              className="story-eb"
              style={{
                fontSize: isMobile ? '11.5px' : 'calc(16.5 * var(--u))',
              }}
            >
              الفصل الثاني — التكوين
            </div>
            <h2
              className="story-h"
              style={{
                marginTop: isMobile ? '8px' : 'calc(18 * var(--u))',
                fontSize: isMobile
                  ? 'clamp(24px, 6.2vw, 40px)'
                  : 'calc(54 * var(--u))',
                lineHeight: 1.2,
              }}
            >
              نكهةٌ في كلّ طبقة.
            </h2>
          </div>

          {/* Four Layer Labels with Leader Lines */}
          {LAYER_LABELS.map((item, idx) => (
            <div
              key={item.label}
              ref={(el) => {
                labelRefs.current[idx] = el;
              }}
              className="absolute flex items-center -translate-y-1/2"
              style={{
                opacity: 0,
                visibility: 'hidden',
                gap: isMobile ? '7px' : 'calc(12 * var(--u))',
              }}
            >
              <div
                ref={(el) => {
                  lineRefs.current[idx] = el;
                }}
                className="bg-[#F6EEDC] origin-left shrink-0"
                style={{ height: '1.5px', width: '80px' }}
              />
              <span
                dir="rtl"
                className="font-cairo font-semibold text-[#F6EEDC] whitespace-nowrap"
                style={{
                  fontSize: isMobile ? '11px' : 'calc(18.5 * var(--u))',
                }}
              >
                {item.label}
              </span>
            </div>
          ))}

          {/* Section 2 Prev / Next Chevron Arrows (desktop) */}
          <div
            ref={arrowsRef}
            className="absolute inset-0 pointer-events-none"
            style={{ opacity: 0, visibility: 'hidden' }}
          >
            <button
              type="button"
              onClick={() => scrollToProgressRef.current?.(0.3, 1.2)}
              aria-label="الرجوع لمرحلة الصوص"
              className="pointer-events-auto absolute cursor-pointer text-[#F6EEDC] hover:text-[#E3B23C] transition-colors -translate-y-1/2 focus-visible:outline-2 focus-visible:outline-[#E3B23C]"
              style={{
                left: 'calc(28 * var(--u))',
                top: 'calc(50% + 47 * var(--u))',
                width: 'calc(22 * var(--u))',
                height: 'calc(42 * var(--u))',
              }}
            >
              <svg viewBox="0 0 26 44" className="w-full h-full" fill="none">
                <path
                  d="M24 2L3 22l21 20"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => scrollToProgressRef.current?.(0.4, 1.2)}
              aria-label="الانتقال لتفصيل الطبقات"
              className="pointer-events-auto absolute cursor-pointer text-[#F6EEDC] hover:text-[#E3B23C] transition-colors -translate-y-1/2 focus-visible:outline-2 focus-visible:outline-[#E3B23C]"
              style={{
                right: 'calc(28 * var(--u))',
                top: 'calc(50% + 47 * var(--u))',
                width: 'calc(22 * var(--u))',
                height: 'calc(42 * var(--u))',
              }}
            >
              <svg viewBox="0 0 26 44" className="w-full h-full" fill="none">
                <path
                  d="M2 2l21 20L2 42"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Layer 3C: Section 3 Copy + 6 Clickable Plinth Tags (#u3) */}
        <div id="u3" className="absolute inset-0 pointer-events-none z-10">
          <div
            id="s3t"
            ref={s3tRef}
            dir="rtl"
            className="absolute text-right"
            style={{
              opacity: 0,
              visibility: 'hidden',
              ...(isMobile
                ? { right: '22px', left: '22px', top: '84px' }
                : {
                    left: 'calc(50% + (76 - 720) * var(--u))',
                    top: 'calc(50% + (72 - 405) * var(--u))',
                    width: 'calc(430 * var(--u))',
                  }),
            }}
          >
            <h2
              className="story-h"
              style={{
                fontSize: isMobile
                  ? 'clamp(28px, 6.8vw, 44px)'
                  : 'calc(54 * var(--u))',
                lineHeight: 1.22,
              }}
            >
              برجرٌ لكلّ
              <br />
              شهيّة.
            </h2>

            <p
              className="font-ruqaa text-[#F6EEDC]/90"
              style={{
                marginTop: isMobile ? '2px' : 'calc(2 * var(--u))',
                fontSize: isMobile ? '20px' : 'calc(30 * var(--u))',
                lineHeight: 1.35,
              }}
            >
              قائمة الدار.
            </p>

            <div
              className="pointer-events-auto"
              style={{ marginTop: isMobile ? '14px' : 'calc(22 * var(--u))' }}
            >
              <button
                type="button"
                onClick={onOrderNow}
                className="inline-flex items-center justify-center rounded-full bg-[#E3B23C] text-[#17130F] hover:bg-[#f0c251] font-cairo font-bold transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-black/40"
                style={{
                  height: isMobile ? '42px' : 'calc(55 * var(--u))',
                  paddingInline: isMobile ? '20px' : 'calc(34 * var(--u))',
                  gap: isMobile ? '10px' : 'calc(14 * var(--u))',
                  fontSize: isMobile ? '13px' : 'calc(15.5 * var(--u))',
                }}
              >
                <span>استكشف القائمة</span>
                <ArrowLeftSvg
                  className={
                    isMobile
                      ? 'w-4 h-3'
                      : 'w-[calc(22*var(--u))] h-[calc(12*var(--u))]'
                  }
                />
              </button>
            </div>
          </div>

          {/* 6 Clickable Plinth Tags */}
          {PLINTH_TAGS.map((tag, idx) => (
            <button
              key={tag.key}
              type="button"
              ref={(el) => {
                tagRefs.current[idx] = el;
              }}
              onClick={() => handleTagClick(tag.productId)}
              aria-label={`عرض وتخصيص برجر ${tag.label}`}
              className="pointer-events-auto group absolute flex flex-col items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E3B23C]"
              style={{
                opacity: 0,
                visibility: 'hidden',
                gap: isMobile ? '5px' : 'calc(8 * var(--u))',
              }}
            >
              <span
                dir="rtl"
                className="font-cairo font-semibold text-[#F6EEDC] group-hover:text-[#E3B23C] transition-colors whitespace-nowrap"
                style={{
                  fontSize: isMobile ? '10.5px' : 'calc(17 * var(--u))',
                }}
              >
                {tag.label}
              </span>
              <span
                className="block bg-[#F6EEDC] group-hover:bg-[#E3B23C] transition-colors"
                style={{
                  width: '1.5px',
                  height: isMobile ? '8px' : 'calc(20 * var(--u))',
                }}
              />
            </button>
          ))}
        </div>

        {/* Layer 4: Three Slider Dashes (#dash) */}
        <div
          id="dash"
          ref={dashWrapRef}
          className="absolute left-1/2 -translate-x-1/2 z-10 flex items-center pointer-events-none"
          style={
            isMobile
              ? { bottom: '22px', gap: '12px' }
              : {
                  top: 'calc(50% + (793 - 405) * var(--u))',
                  gap: 'calc(16 * var(--u))',
                }
          }
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="block transition-colors duration-400"
              style={{
                width: isMobile ? '28px' : 'calc(44 * var(--u))',
                height: '2.5px',
                backgroundColor:
                  activeDash === i ? '#E3B23C' : 'rgba(246, 238, 220, 0.85)',
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
