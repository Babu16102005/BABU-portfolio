import React, { useEffect, useRef } from 'react';
import { drawHolo } from './holoArtifacts';

/**
 * HoloArtifact — a small canvas that paints a rotating 3D wireframe.
 * The rAF loop only runs while the canvas is on screen; reduced-motion users
 * get a single static frame.
 */
const HoloArtifact = ({ variant = 'portal', hot = false, pointerRef = null }) => {
  const canvasRef = useRef(null);
  const hotRef = useRef(hot);
  const boxRef = useRef({ w: 0, h: 0 });

  useEffect(() => {
    hotRef.current = hot;
  }, [hot]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = mq.matches;
    let raf = 0;
    let visible = false;
    let t0 = performance.now();

    const paint = (now) => {
      const { w, h } = boxRef.current;
      if (!w || !h) return;
      drawHolo(ctx, {
        variant,
        time: (now - t0) / 1000,
        hot: hotRef.current,
        w,
        h,
        tilt: pointerRef ? pointerRef.current : null,
        reduce,
      });
    };

    const tick = (now) => {
      paint(now);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (raf || reduce || !visible) return;
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (boxRef.current.w === w && boxRef.current.h === h && canvas.width === Math.round(w * dpr)) return;
      boxRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(performance.now());
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) start();
        else stop();
      },
      { rootMargin: '140px 0px' }
    );
    io.observe(canvas);

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const onMotionChange = () => {
      reduce = mq.matches;
      if (reduce) {
        stop();
        paint(performance.now());
      } else {
        start();
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onMotionChange);

    return () => {
      io.disconnect();
      ro.disconnect();
      stop();
      if (mq.removeEventListener) mq.removeEventListener('change', onMotionChange);
    };
  }, [variant, pointerRef]);

  return <canvas ref={canvasRef} className="pcard__holo" aria-hidden="true" />;
};

export default HoloArtifact;
