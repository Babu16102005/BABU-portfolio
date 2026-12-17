import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import './HyperKineticHero.css';

const HyperKineticHero = () => {
  const rootRef = useRef(null);
  const cursorRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const cursor = cursorRef.current;
    if (!root || !cursor) return undefined;

    const handleMouseMove = (event) => {
      // the dot is a hero-only cursor: hide it once the hero scrolls away
      const rect = root.getBoundingClientRect();
      const inHero = event.clientY >= rect.top && event.clientY <= rect.bottom;
      cursor.style.opacity = inHero ? '1' : '0';
      cursor.style.visibility = inHero ? 'visible' : 'hidden';
      gsap.to(cursor, {
        x: event.clientX,
        y: event.clientY,
        duration: 0.12,
        ease: 'power2.out',
      });
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Scroll-velocity skew on the hero content
    const scrollContent = root.querySelector('#hero-scroll-content');
    const skewSetter = scrollContent
      ? gsap.quickSetter(scrollContent, 'skewY', 'deg')
      : null;
    const proxy = { skew: 0 };
    let lastScrollTop = window.scrollY;
    let rafId;

    const skewLoop = () => {
      if (skewSetter) {
        const currentScroll = window.scrollY;
        const delta = currentScroll - lastScrollTop;
        lastScrollTop = currentScroll;

        const skew = gsap.utils.clamp(-10, 10, delta * 0.1);
        if (Math.abs(skew) > Math.abs(proxy.skew)) {
          proxy.skew = skew;
          gsap.to(proxy, {
            skew: 0,
            duration: 0.8,
            ease: 'power3.out',
            overwrite: true,
            onUpdate: () => skewSetter(proxy.skew),
          });
        }
      }
      rafId = requestAnimationFrame(skewLoop);
    };

    rafId = requestAnimationFrame(skewLoop);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={rootRef} className="hyper-kinetic-hero">
      <div className="noise" aria-hidden="true" />
      <div ref={cursorRef} id="hero-cursor" aria-hidden="true" />

      <div id="hero-scroll-content">
        <section className="hero">
          <div className="hero-bg-poster">
            <img src="/portfolio_image.png" alt="Babu Portrait" />
          </div>
          <div className="hero-title-container">
            <h1>
              <div className="word">BABU B</div>
            </h1>
            <div className="hero-role">FULL STACK DEVELOPER</div>
          </div>

          <div className="tape-wrapper">
            <div className="tape-text">
              BABU B ✦ FULL STACK ENGINEER ✦ CREATIVE TECHNOLOGIST ✦ SYSTEM ARCHITECT ✦ BABU B ✦ FULL STACK ENGINEER ✦ CREATIVE TECHNOLOGIST ✦
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HyperKineticHero;
