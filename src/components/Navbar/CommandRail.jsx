import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NAV_SECTORS, RESUME_URL, SECTORS } from '../../data/sectors';
import './CommandRail.css';

const DESKTOP_QUERY = '(min-width: 1100px)';
const MOBILE_OFFSET = 68;

const CommandRail = () => {
  const rootRef = useRef(null);
  const pctRef = useRef(null);
  const clockRef = useRef(null);
  const toggleRef = useRef(null);
  const indexRef = useRef(null);
  const firstLinkRef = useRef(null);
  const pendingRef = useRef(null);

  const [active, setActive] = useState('home');
  const [open, setOpen] = useState(false);

  /* ---- scroll spy + integrated progress ------------------------------- */
  useEffect(() => {
    let raf = null;

    const measure = () => {
      raf = null;
      const root = rootRef.current;
      if (!root) return;

      const y = window.scrollY || window.pageYOffset || 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, y / max));

      root.style.setProperty('--scroll-p', p.toFixed(4));
      if (pctRef.current) {
        pctRef.current.textContent = String(Math.round(p * 100)).padStart(3, '0');
      }

      const probe = window.innerHeight * 0.42;
      let current = SECTORS[0].id;
      for (let i = 0; i < SECTORS.length; i += 1) {
        const el = document.getElementById(SECTORS[i].id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= probe) current = SECTORS[i].id;
      }
      if (max - y < 4) current = SECTORS[SECTORS.length - 1].id;
      setActive((prev) => (prev === current ? prev : current));
    };

    const schedule = () => {
      if (raf == null) raf = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf != null) cancelAnimationFrame(raf);
    };
  }, []);

  /* ---- live IST clock (written straight to the DOM, no re-renders) ------ */
  useEffect(() => {
    const node = clockRef.current;
    if (!node) return undefined;

    let formatter = null;
    try {
      formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    } catch (error) {
      formatter = null;
    }

    const write = () => {
      const now = new Date();
      node.textContent = formatter ? formatter.format(now) : now.toLocaleTimeString();
    };

    write();
    const id = window.setInterval(write, 1000);
    return () => window.clearInterval(id);
  }, []);

  /* ---- close the drawer if the viewport grows onto the desktop spine ----- */
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event) => {
      if (event.matches) setOpen(false);
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, []);

  /* ---- drawer: scroll lock, focus, Escape, focus trap ------------------- */
  useEffect(() => {
    if (!open) return undefined;

    const lenis = window.lenis;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('rail-index-open');
    lenis?.stop?.();

    const focusTimer = window.setTimeout(() => {
      firstLinkRef.current?.focus({ preventScroll: true });
    }, 80);

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        toggleRef.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key !== 'Tab') return;

      const node = indexRef.current;
      if (!node) return;
      const items = Array.from(node.querySelectorAll('a[href]'));
      if (!items.length) return;

      const first = items[0];
      const last = items[items.length - 1];
      const activeEl = document.activeElement;

      if (event.shiftKey && (activeEl === first || !node.contains(activeEl))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (activeEl === last || !node.contains(activeEl))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('rail-index-open');
      lenis?.start?.();
    };
  }, [open]);

  /* ---- smooth scroll to a sector --------------------------------------- */
  const scrollToSector = useCallback((id) => {
    const target = document.getElementById(id);
    if (!target) return;

    const isDesktop =
      typeof window.matchMedia === 'function' && window.matchMedia(DESKTOP_QUERY).matches;
    const offset = isDesktop ? 0 : MOBILE_OFFSET;

    const lenis = window.lenis;
    if (lenis && typeof lenis.scrollTo === 'function') {
      lenis.start?.();
      lenis.scrollTo(target, { offset: -offset, duration: 1.4 });
    } else {
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }

    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', `#${id}`);
    }
  }, []);

  const goTo = useCallback((event, id) => {
    if (event) event.preventDefault();
    if (!document.getElementById(id)) return;

    if (open) {
      // The drawer owns the scroll lock; hand the jump to the effect below so
      // body overflow and Lenis are released before the scroll starts.
      pendingRef.current = id;
      setOpen(false);
      return;
    }

    scrollToSector(id);
  }, [open, scrollToSector]);

  /* ---- run a navigation that was queued while the drawer was open ------ */
  useEffect(() => {
    if (open) return undefined;
    const id = pendingRef.current;
    if (!id) return undefined;
    pendingRef.current = null;

    const raf = requestAnimationFrame(() => scrollToSector(id));
    return () => cancelAnimationFrame(raf);
  }, [open, scrollToSector]);

  const activeSector = SECTORS.find((sector) => sector.id === active) || SECTORS[0];

  return (
    <header ref={rootRef} className={`rail ${open ? 'is-open' : ''}`}>
      {/* ---------- desktop: the Sector Spine ---------- */}
      <aside className="spine">
        <a
          className="spine__cap"
          href="#home"
          onClick={(event) => goTo(event, 'home')}
          aria-label="Babu B — back to the start"
        >
          <span aria-hidden="true">B</span>
        </a>

        <nav className="spine__nav" aria-label="Sections">
          <ul className="spine__list">
            {SECTORS.map((sector) => {
              const isActive = active === sector.id;
              return (
                <li key={sector.id} className="spine__cell">
                  <a
                    href={`#${sector.id}`}
                    onClick={(event) => goTo(event, sector.id)}
                    className={`spine__item${isActive ? ' is-active' : ''}`}
                    aria-current={isActive ? 'location' : undefined}
                  >
                    <span className="spine__num" aria-hidden="true">{sector.num}</span>
                    <span className="spine__label">{sector.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="spine__foot">
          <div className="spine__meter" aria-hidden="true">
            <span className="spine__pct"><span ref={pctRef}>000</span><em>%</em></span>
            <span className="spine__meter-cap">SCROLL</span>
          </div>

          <span className="spine__clock" aria-hidden="true">
            <span className="spine__clock-tag">IST</span>
            <span className="spine__clock-time" ref={clockRef}>--:--:--</span>
          </span>

          <a
            className="spine__resume"
            href={RESUME_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            RESUME <span aria-hidden="true">&#8599;</span>
          </a>

          <a
            className="spine__talk"
            href="#contact"
            onClick={(event) => goTo(event, 'contact')}
          >
            TALK <span aria-hidden="true">&rarr;</span>
          </a>
        </div>

        <span className="spine__progress" aria-hidden="true">
          <span className="spine__progress-fill" />
          <span className="spine__progress-head" />
        </span>
      </aside>

      {/* ---------- below 1100px: compact bar + drawer toggle ---------- */}
      <div className="mbar">
        <a
          className="mbar__cap"
          href="#home"
          onClick={(event) => goTo(event, 'home')}
          aria-label="Babu B — back to the start"
        >
          <span aria-hidden="true">B</span>
        </a>

        <div className="mbar__id">
          <span className="mbar__name">BABU</span>
          <span key={activeSector.id} className="mbar__readout" aria-hidden="true">
            <i className="mbar__pulse" />
            <span className="mbar__num">{activeSector.num}</span>
            <span className="mbar__slash">//</span>
            <span className="mbar__sec">{activeSector.label}</span>
          </span>
        </div>

        <a
          className="mbar__cta"
          href="#contact"
          onClick={(event) => goTo(event, 'contact')}
          aria-label="Go to contact"
        >
          <span aria-hidden="true">&rarr;</span>
        </a>

        <button
          ref={toggleRef}
          type="button"
          className={`mbar__toggle ${open ? 'is-open' : ''}`}
          aria-expanded={open}
          aria-controls="site-index"
          aria-label={open ? 'Close section index' : 'Open section index'}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="mbar__toggle-glyph" aria-hidden="true"><i /><i /></span>
        </button>

        <span className="mbar__progress" aria-hidden="true">
          <span className="mbar__progress-fill" />
          <span className="mbar__progress-head" />
        </span>
      </div>

      {/* ---------- full-screen section index (below 1100px) ---------- */}
      <div
        id="site-index"
        ref={indexRef}
        className={`rail__index ${open ? 'is-open' : ''}`}
        aria-hidden={!open}
        inert={open ? undefined : true}
      >
        <div className="rail__index-head">
          <span className="rail__index-kicker">SECTION INDEX</span>
          <span className="rail__index-count">05 / SECTORS</span>
        </div>

        <ul className="rail__index-list">
          {NAV_SECTORS.map((sector, i) => {
            const isActive = active === sector.id;
            return (
              <li key={sector.id} style={{ '--i': i }}>
                <a
                  href={`#${sector.id}`}
                  ref={i === 0 ? firstLinkRef : undefined}
                  onClick={(event) => goTo(event, sector.id)}
                  className={isActive ? 'is-active' : ''}
                  aria-current={isActive ? 'location' : undefined}
                >
                  <span className="rail__index-num">{sector.num}</span>
                  <span className="rail__index-label">{sector.label}</span>
                  <span className="rail__index-sub">{sector.sub}</span>
                  <span className="rail__index-arrow" aria-hidden="true">&rarr;</span>
                </a>
              </li>
            );
          })}
        </ul>

        <div className="rail__index-foot">
          <span className="rail__index-status">
            <i className="rail__pulse" />
            OPEN TO WORK
          </span>
          <a
            className="rail__index-resume"
            href={RESUME_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            RESUME <span aria-hidden="true">&#8599;</span>
          </a>
        </div>
      </div>
    </header>
  );
};

export default CommandRail;
