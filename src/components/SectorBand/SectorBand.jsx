import React, { useEffect, useRef } from 'react';
import { SECTORS } from '../../data/sectors';
import { registerScrubTarget } from './scrub';
import './SectorBand.css';

const TICKER_COPIES = 8;

/**
 * SectorBand — the scrubbed transition between two sections.
 * While it crosses the viewport it performs a "splice":
 * the outgoing sector label exits upward, the incoming label rises into place,
 * and a lime transfer rail draws across between them. Everything is driven by
 * `--p` (set by scrub.js) so the transition is literally the scroll position.
 */
const SectorBand = ({ to }) => {
  const ref = useRef(null);
  const toIdx = Math.max(0, SECTORS.findIndex((s) => s.id === to));
  const from = SECTORS[Math.max(0, toIdx - 1)];
  const target = SECTORS[toIdx] || SECTORS[SECTORS.length - 1];

  useEffect(() => registerScrubTarget(ref.current), []);

  return (
    <div ref={ref} className="sector-band" aria-hidden="true">
      <div className="sector-band__ticker">
        <div className="sector-band__ticker-track">
          {Array.from({ length: TICKER_COPIES }).map((_, i) => (
            <span key={i} className="sector-band__ticker-seg">
              SECTOR TRANSFER <b>//</b> {from.num} {from.label} <b>&rarr;</b> {target.num} {target.label} <i>&#10022;</i>
            </span>
          ))}
        </div>
      </div>

      <div className="sector-band__row sector-band__row--out">
        <span className="sector-band__num">{from.num}</span>
        <span className="sector-band__word">{from.label}</span>
        <span className="sector-band__tag">EXIT // {from.sub}</span>
      </div>

      <div className="sector-band__rail">
        <span className="sector-band__rail-fill" />
        <span className="sector-band__rail-head" />
      </div>

      <div className="sector-band__row sector-band__row--in">
        <span className="sector-band__num">{target.num}</span>
        <span className="sector-band__word">{target.label}</span>
        <span className="sector-band__tag">ENTER // {target.sub}</span>
      </div>
    </div>
  );
};

export default SectorBand;
