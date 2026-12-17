/**
 * holoArtifacts.js
 * Tiny hand-rolled 3D wireframe renderer for the project-card "holo bay".
 * No WebGL, no three.js: geometry is authored as 3D polylines, rotated with a
 * simple Y-then-X rotation, perspective-projected to 2D and stroked back-to-front
 * so the near edges burn brighter than the far ones.
 */

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* geometry helpers                                                    */
/* ------------------------------------------------------------------ */

const poly = (...pts) => ({ pts });

function circle(c, r, u, v, n = 32) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const ca = Math.cos(a) * r;
    const sa = Math.sin(a) * r;
    pts.push([
      c[0] + ca * u[0] + sa * v[0],
      c[1] + ca * u[1] + sa * v[1],
      c[2] + ca * u[2] + sa * v[2],
    ]);
  }
  return { pts };
}

function box(cx, cy, cz, sx, sy, sz) {
  const x = sx / 2;
  const y = sy / 2;
  const z = sz / 2;
  const v = [
    [cx - x, cy - y, cz - z], [cx + x, cy - y, cz - z],
    [cx + x, cy + y, cz - z], [cx - x, cy + y, cz - z],
    [cx - x, cy - y, cz + z], [cx + x, cy - y, cz + z],
    [cx + x, cy + y, cz + z], [cx - x, cy + y, cz + z],
  ];
  const e = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  return e.map(([a, b]) => ({ pts: [v[a], v[b]] }));
}

function torus(major, tube, u = [1, 0, 0], v = [0, 1, 0], nMajor = 22, nMinor = 6) {
  const n = [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const segs = [];
  for (let i = 0; i < nMajor; i++) {
    const th = (i / nMajor) * TAU;
    const ct = Math.cos(th);
    const st = Math.sin(th);
    const ring = [];
    for (let j = 0; j <= nMinor; j++) {
      const ph = (j / nMinor) * TAU;
      const rad = major + tube * Math.cos(ph);
      const off = tube * Math.sin(ph);
      ring.push([
        rad * (ct * u[0] + st * v[0]) + off * n[0],
        rad * (ct * u[1] + st * v[1]) + off * n[1],
        rad * (ct * u[2] + st * v[2]) + off * n[2],
      ]);
    }
    segs.push({ pts: ring });
  }
  return segs;
}

/* ------------------------------------------------------------------ */
/* the six artifacts                                                   */
/* ------------------------------------------------------------------ */

// 01 — portal gateway: nested arches extruded through depth
function portal() {
  const segs = [];
  const arch = (r, top, z, bottom) => {
    const pts = [[-r, bottom, z], [-r, top - r, z]];
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI - (i / 18) * Math.PI;
      pts.push([r * Math.cos(a), top - r + r * Math.sin(a), z]);
    }
    pts.push([r, bottom, z]);
    return { pts };
  };
  const D = 0.2;
  segs.push(arch(0.62, 0.68, -D, -0.72), arch(0.62, 0.68, D, -0.72));
  segs.push(arch(0.62, 0.68, 0, -0.72));
  segs.push(arch(0.42, 0.5, 0, -0.72));
  segs.push(arch(0.24, 0.34, 0, -0.72));
  // depth rungs tying the two outer shells together
  const outer = arch(0.62, 0.68, -D, -0.72).pts;
  for (let i = 2; i < outer.length - 1; i += 3) {
    segs.push({ pts: [outer[i], [outer[i][0], outer[i][1], D]] });
  }
  segs.push(...box(0, -0.78, 0, 1.62, 0.1, 0.62));
  return segs;
}

// 02 — vinyl torus: platter, rim, grooves, spindle
function vinyl() {
  const segs = [];
  segs.push(...torus(0.66, 0.13, [1, 0, 0], [0, 1, 0], 24, 6));
  segs.push(circle([0, 0, 0], 0.84, [1, 0, 0], [0, 1, 0], 40));
  segs.push(circle([0, 0, 0], 0.5, [1, 0, 0], [0, 1, 0], 34));
  segs.push(circle([0, 0, 0], 0.32, [1, 0, 0], [0, 1, 0], 28));
  segs.push(circle([0, 0, 0], 0.12, [1, 0, 0], [0, 1, 0], 18));
  segs.push(poly([0, 0, -0.16], [0, 0, 0.16]));
  segs.push(...box(0, -0.9, 0, 0.9, 0.08, 0.4));
  return segs;
}

// 03 — neural layer graph
function neural() {
  const segs = [];
  const layers = [
    { z: -0.78, n: 3 },
    { z: -0.26, n: 4 },
    { z: 0.26, n: 4 },
    { z: 0.78, n: 2 },
  ];
  const node = (z, i, n) => [0, 0.52 - (i * 1.04) / Math.max(1, n - 1), z];
  const nodes = layers.map((l) => Array.from({ length: l.n }, (_, i) => node(l.z, i, l.n)));
  for (let L = 0; L < layers.length - 1; L++) {
    for (const a of nodes[L]) {
      for (const b of nodes[L + 1]) segs.push({ pts: [a, b], w: 0.8 });
    }
  }
  layers.forEach((l, L) => {
    const half = 0.42;
    const top = 0.64;
    const bot = -0.64;
    segs.push(poly([-half, top, l.z], [half, top, l.z], [half, bot, l.z], [-half, bot, l.z], [-half, top, l.z]));
    for (const p of nodes[L]) {
      segs.push(poly([p[0] - 0.1, p[1], p[2]], [p[0] + 0.1, p[1], p[2]]));
      segs.push(poly([p[0], p[1] - 0.1, p[2]], [p[0], p[1] + 0.1, p[2]]));
    }
  });
  return segs;
}

// 04 — analytics bars
function chart() {
  const segs = [];
  const cols = 4;
  const rows = 2;
  const heights = [0.42, 0.86, 0.62, 1.02, 0.7, 0.34, 0.94, 0.54];
  const stepX = 0.44;
  const stepZ = 0.5;
  const base = -0.62;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const h = heights[i];
      const cx = (c - (cols - 1) / 2) * stepX;
      const cz = (r - (rows - 1) / 2) * stepZ;
      segs.push(...box(cx, base + h / 2, cz, 0.24, h, 0.24));
      segs.push(poly([cx, base + h, cz], [cx, base + h + 0.12, cz]));
    }
  }
  for (let i = 0; i <= cols; i++) {
    const x = (i - cols / 2) * stepX;
    segs.push(poly([x, base, -0.62], [x, base, 0.62]));
  }
  for (let j = 0; j <= rows; j++) {
    const z = (j - rows / 2) * stepZ;
    segs.push(poly([-0.9, base, z], [0.9, base, z]));
  }
  return segs;
}

// 05 — emergency beacon: pulsing ground rings + mast
function beacon(t) {
  const segs = [];
  const y = -0.58;
  for (let i = 0; i < 3; i++) {
    const phase = ((t * 0.34 + i / 3) % 1);
    const r = 0.24 + phase * 0.72;
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * TAU;
      pts.push([Math.cos(a) * r, y + Math.sin(phase * Math.PI) * 0.1, Math.sin(a) * r]);
    }
    segs.push({ pts, w: 0.9 });
  }
  segs.push(poly([0, y, 0], [0, 0.72, 0]));
  segs.push(poly([-0.16, y, 0], [0.16, y, 0]));
  segs.push(poly([0, y, -0.16], [0, y, 0.16]));
  const top = 0.72;
  segs.push(poly([0, top, 0], [-0.17, top - 0.2, 0], [0, top - 0.4, 0], [0.17, top - 0.2, 0], [0, top, 0]));
  segs.push(circle([0, 0.06, 0], 0.3, [1, 0, 0], [0, 1, 0], 26));
  return segs;
}

// 06 — linked rings (two interlocked tori + orbit)
function rings() {
  const segs = [];
  const R = 0.56;
  const T = 0.075;
  segs.push(...torus(R, T, [1, 0, 0], [0, 1, 0], 18, 4));
  segs.push(...torus(R, T, [1, 0, 0], [0, 0, 1], 18, 4));
  segs.push(circle([0, 0, 0], 0.92, [1, 0, 0], [0, 0, 1], 36));
  segs.push(circle([0, 0, 0], 0.74, [0, 1, 0], [0, 0, 1], 30));
  return segs;
}

const ARTIFACTS = { portal, vinyl, neural, chart, beacon, rings };

const META = {
  portal: { speed: 0.34, tilt: 0.1 },
  vinyl: { speed: 0.5, tilt: 0.42 },
  neural: { speed: 0.28, tilt: 0.2 },
  chart: { speed: 0.4, tilt: 0.3 },
  beacon: { speed: 0.3, tilt: 0.34 },
  rings: { speed: 0.36, tilt: 0.24 },
};

export const ARTIFACT_KEYS = Object.keys(ARTIFACTS);

/* ------------------------------------------------------------------ */
/* projection + paint                                                  */
/* ------------------------------------------------------------------ */

function project(p, rot, cx, cy, scale) {
  const cY = Math.cos(rot.y);
  const sY = Math.sin(rot.y);
  const x1 = p[0] * cY + p[2] * sY;
  const z1 = -p[0] * sY + p[2] * cY;
  const cX = Math.cos(rot.x);
  const sX = Math.sin(rot.x);
  const y1 = p[1] * cX - z1 * sX;
  const z2 = p[1] * sX + z1 * cX;
  const d = 3.6;
  const f = d / (d + z2);
  return [cx + x1 * f * scale, cy - y1 * f * scale, z2];
}

export function drawHolo(ctx, { variant, time = 0, hot = false, w = 0, h = 0, tilt = null, reduce = false }) {
  if (!w || !h) return;
  const meta = META[variant] || META.portal;
  const build = ARTIFACTS[variant] || portal;
  const t = reduce ? 0.85 : time;
  const tx = tilt ? tilt.x || 0 : 0;
  const ty = tilt ? tilt.y || 0 : 0;
  const rot = {
    y: t * meta.speed * (hot ? 2.6 : 1) + tx * 0.5,
    x: meta.tilt + Math.sin(t * 0.46) * 0.05 + ty * -0.28,
  };

  const cx = w * 0.5;
  const cy = h * 0.5;
  const scale = Math.min(w, h) * 0.285;
  const segs = build(t);

  const list = [];
  for (const s of segs) {
    const pts = s.pts.map((p) => project(p, rot, cx, cy, scale));
    let z = 0;
    for (const p of pts) z += p[2];
    list.push({ pts, z: z / pts.length, w: s.w || 1 });
  }
  list.sort((a, b) => b.z - a.z);

  ctx.clearRect(0, 0, w, h);

  // ambient bloom
  const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.52);
  bloom.addColorStop(0, hot ? 'rgba(204,255,0,0.17)' : 'rgba(204,255,0,0.10)');
  bloom.addColorStop(0.55, 'rgba(204,255,0,0.035)');
  bloom.addColorStop(1, 'rgba(204,255,0,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);

  // pedestal
  const baseY = cy + scale * 0.98;
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(204,255,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY, scale * 0.96, scale * 0.2, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = 'rgba(204,255,0,0.13)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY, scale * 0.62, scale * 0.13, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  // orbiting dash ring
  ctx.setLineDash([2, 7]);
  ctx.lineDashOffset = -t * 14;
  ctx.strokeStyle = 'rgba(204,255,0,0.18)';
  ctx.beginPath();
  ctx.arc(cx, cy, scale * 1.2, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;

  // wireframe, far to near
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of list) {
    const depth = Math.max(0, Math.min(1, (s.z + 1.05) / 2.1));
    const a = Math.min(0.96, (0.2 + 0.66 * (1 - depth)) * (hot ? 1.12 : 1));
    ctx.strokeStyle = `rgba(204,255,0,${a.toFixed(3)})`;
    ctx.lineWidth = (0.7 + (1 - depth) * 0.9) * s.w;
    const pts = s.pts;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }

  // vertex sparks on the near shell
  ctx.fillStyle = 'rgba(226,255,120,0.55)';
  let k = 0;
  for (const s of list) {
    if (s.z > 0.1) continue;
    for (const p of s.pts) {
      if (k++ % 7 !== 0) continue;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 1.05, 0, TAU);
      ctx.fill();
    }
  }

  // thin scan line clipped to the artifact's orbit so it reads as a sweep, not a band
  const scan = ((t * 0.2) % 1) * (h + 24) - 12;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, scale * 1.22, 0, TAU);
  ctx.clip();
  const sg = ctx.createLinearGradient(0, scan - 6, 0, scan + 6);
  sg.addColorStop(0, 'rgba(204,255,0,0)');
  sg.addColorStop(0.5, `rgba(204,255,0,${hot ? 0.14 : 0.08})`);
  sg.addColorStop(1, 'rgba(204,255,0,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(cx - scale * 1.22, scan - 6, scale * 2.44, 12);
  ctx.restore();
}
