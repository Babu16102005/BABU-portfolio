import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import './Bot3D.css';

const LIME = 0xccff00;

/* ------------------------------------------------------------------ */
/*  Visor face — drawn on a 2D canvas and mapped onto the glass plane  */
/* ------------------------------------------------------------------ */

function roundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

function drawVisor(ctx, t, mode, hover, blink) {
    const W = 256;
    const H = 128;
    ctx.clearRect(0, 0, W, H);

    // soft face glow
    const glow = ctx.createRadialGradient(W / 2, H / 2, 12, W / 2, H / 2, 118);
    glow.addColorStop(0, 'rgba(204,255,0,0.24)');
    glow.addColorStop(0.55, 'rgba(204,255,0,0.07)');
    glow.addColorStop(1, 'rgba(204,255,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ccff00';
    ctx.shadowColor = 'rgba(204,255,0,0.9)';
    ctx.shadowBlur = 12;

    if (mode === 'thinking') {
        // three pulsing nodes
        for (let i = 0; i < 3; i++) {
            const phase = (t * 2.1 + i * 0.28) % 1;
            const s = Math.sin(phase * Math.PI);
            const r = 9 + s * 8;
            ctx.beginPath();
            ctx.arc(128 + (i - 1) * 48, 64, r, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (mode === 'open') {
        // live waveform
        const n = 9;
        const bw = 13;
        const gap = 9;
        const total = n * bw + (n - 1) * gap;
        const x0 = (W - total) / 2;
        for (let i = 0; i < n; i++) {
            const env = 1 - (Math.abs(i - (n - 1) / 2) / ((n - 1) / 2)) * 0.45;
            const h = 14 + 42 * env * Math.abs(Math.sin(t * 5.2 + i * 0.72));
            roundedRect(ctx, x0 + i * (bw + gap), 64 - h / 2, bw, h, bw / 2);
            ctx.fill();
        }
    } else {
        // eyes
        const wake = hover;
        const ew = 46;
        const eh = (50 + wake * 10) * (1 - blink * 0.92);
        const eyeY = 64 - (wake * 3) / 2;
        roundedRect(ctx, 80 - ew / 2, eyeY - eh / 2, ew, eh, ew / 2);
        ctx.fill();
        roundedRect(ctx, 176 - ew / 2, eyeY - eh / 2, ew, eh, ew / 2);
        ctx.fill();
    }
    ctx.shadowBlur = 0;
}

function makeGlowTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(204,255,0,0.95)');
    grad.addColorStop(0.35, 'rgba(204,255,0,0.42)');
    grad.addColorStop(1, 'rgba(204,255,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
}

/* ------------------------------------------------------------------ */
/*  CSS fallback (no WebGL)                                            */
/* ------------------------------------------------------------------ */

function FallbackBot() {
    return (
        <svg className="bot3d-fallback" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
            <ellipse cx="50" cy="90" rx="24" ry="5" fill="rgba(204,255,0,0.22)" />
            <g className="bot3d-fallback__body">
                <line x1="70" y1="30" x2="74" y2="12" stroke="#3a3f48" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="74.5" cy="10.5" r="3.4" fill="#ccff00" />
                <rect x="10" y="46" width="12" height="20" rx="5" fill="#3a3f48" />
                <rect x="78" y="46" width="12" height="20" rx="5" fill="#3a3f48" />
                <rect x="21" y="32" width="58" height="44" rx="16" fill="#121419" stroke="#333840" strokeWidth="1.4" />
                <rect x="31" y="47" width="15" height="17" rx="7.5" fill="#ccff00" className="bot3d-fallback__eye" />
                <rect x="54" y="47" width="15" height="17" rx="7.5" fill="#ccff00" className="bot3d-fallback__eye" />
                <rect x="42" y="80" width="16" height="8" rx="4" fill="#121419" stroke="#333840" strokeWidth="1.2" />
            </g>
        </svg>
    );
}

/* ------------------------------------------------------------------ */
/*  Bot3D                                                              */
/* ------------------------------------------------------------------ */

export default function Bot3D({ mode = 'idle' }) {
    const hostRef = useRef(null);
    const modeRef = useRef(mode);
    const staticRenderRef = useRef(null);
    const [fallback, setFallback] = useState(false);

    useEffect(() => {
        modeRef.current = mode;
        staticRenderRef.current?.();
    }, [mode]);

    useEffect(() => {
        const host = hostRef.current;
        if (!host || fallback) return undefined;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: true,
                powerPreference: 'low-power',
            });
        } catch (err) {
            setFallback(true);
            return undefined;
        }

        const canvas = renderer.domElement;
        canvas.className = 'bot3d__canvas';
        canvas.setAttribute('aria-hidden', 'true');
        host.appendChild(canvas);

        renderer.setClearColor(0x000000, 0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.02;

        /* ---------------- scene ---------------- */
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
        camera.position.set(0, 0.05, 6.4);
        camera.lookAt(0, 0.05, 0);

        const pmrem = new THREE.PMREMGenerator(renderer);
        const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envRT.texture;
        pmrem.dispose();

        /* ---------------- textures ---------------- */
        const visorCanvas = document.createElement('canvas');
        visorCanvas.width = 256;
        visorCanvas.height = 128;
        const vctx = visorCanvas.getContext('2d');
        const visorTex = new THREE.CanvasTexture(visorCanvas);
        visorTex.encoding = THREE.sRGBEncoding;
        visorTex.anisotropy = 4;
        const glowTex = makeGlowTexture();

        /* ---------------- materials ---------------- */
        const shellMat = new THREE.MeshStandardMaterial({
            color: 0x0d1014,
            metalness: 0.9,
            roughness: 0.24,
            envMapIntensity: 1.0,
        });
        const darkMat = new THREE.MeshStandardMaterial({
            color: 0x0a0c10,
            metalness: 0.55,
            roughness: 0.5,
            envMapIntensity: 0.9,
        });
        const steelMat = new THREE.MeshStandardMaterial({
            color: 0x474e59,
            metalness: 0.95,
            roughness: 0.18,
            envMapIntensity: 1.35,
        });
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0x010203,
            metalness: 0.3,
            roughness: 0.06,
            envMapIntensity: 1.5,
        });
        const limeMat = new THREE.MeshBasicMaterial({ color: LIME, toneMapped: false });
        const screenMat = new THREE.MeshBasicMaterial({
            map: visorTex,
            transparent: true,
            depthWrite: false,
            toneMapped: false,
        });
        const glowMat = new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffffff,
            transparent: true,
            opacity: 0.5,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
        });

        /* ---------------- build the bot ---------------- */
        const bot = new THREE.Group();
        scene.add(bot);

        // head
        const headPivot = new THREE.Group();
        headPivot.position.y = 0.38;
        bot.add(headPivot);

        const shell = new THREE.Mesh(new RoundedBoxGeometry(1.34, 1.04, 0.92, 6, 0.34), shellMat);
        headPivot.add(shell);

        const visorFrame = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.58, 0.34, 5, 0.15), glassMat);
        visorFrame.position.set(0, 0, 0.36);
        headPivot.add(visorFrame);

        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.46), screenMat);
        screen.position.set(0, 0, 0.535);
        headPivot.add(screen);

        // ear pods
        const earGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.16, 32);
        const capGeo = new THREE.CircleGeometry(0.085, 24);
        [-1, 1].forEach((side) => {
            const ear = new THREE.Mesh(earGeo, steelMat);
            ear.rotation.z = Math.PI / 2;
            ear.position.set(side * 0.74, 0, 0);
            headPivot.add(ear);

            const cap = new THREE.Mesh(capGeo, limeMat);
            cap.position.set(side * 0.822, 0, 0);
            cap.rotation.y = (side * Math.PI) / 2;
            headPivot.add(cap);
        });

        // antenna
        const antenna = new THREE.Group();
        antenna.position.set(0.34, 0.5, -0.06);
        headPivot.add(antenna);

        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.34, 12), steelMat);
        rod.position.y = 0.17;
        antenna.add(rod);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 16), limeMat);
        tip.position.y = 0.37;
        antenna.add(tip);

        // neck
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.26, 24), darkMat);
        neck.position.y = -0.33;
        bot.add(neck);

        // body
        const bodyPivot = new THREE.Group();
        bodyPivot.position.y = -0.66;
        bot.add(bodyPivot);

        const torso = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.62, 0.66, 6, 0.26), shellMat);
        bodyPivot.add(torso);

        const chest = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.07, 0.05, 3, 0.025), limeMat);
        chest.position.set(0, 0.06, 0.342);
        bodyPivot.add(chest);

        // gyro ring
        const gyroSpin = new THREE.Group();
        gyroSpin.position.y = -0.6;
        bot.add(gyroSpin);

        const gyroTilt = new THREE.Group();
        gyroTilt.rotation.set(0.12, 0, 0.13);
        gyroSpin.add(gyroTilt);

        const ringTilt = new THREE.Group();
        ringTilt.rotation.x = Math.PI / 2;
        gyroTilt.add(ringTilt);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.028, 10, 80), steelMat);
        ringTilt.add(ring);

        const arc = new THREE.Mesh(
            new THREE.TorusGeometry(0.845, 0.036, 10, 32, Math.PI * 0.55),
            limeMat
        );
        ringTilt.add(arc);

        // hover glow
        const glow = new THREE.Sprite(glowMat);
        glow.position.set(0, -1.0, 0);
        glow.scale.set(1.7, 0.95, 1);
        bot.add(glow);

        /* ---------------- lighting ---------------- */
        const hemi = new THREE.HemisphereLight(0xffffff, 0x080808, 0.3);
        scene.add(hemi);

        const key = new THREE.DirectionalLight(0xffffff, 1.25);
        key.position.set(2.4, 3.2, 4.2);
        scene.add(key);

        const rim = new THREE.DirectionalLight(0xccff00, 3.0);
        rim.position.set(-3.2, 1.2, -2.6);
        scene.add(rim);

        const fill = new THREE.DirectionalLight(0x9fb4ff, 0.55);
        fill.position.set(-2.0, -1.0, 3.0);
        scene.add(fill);

        // lime bounce from the visor onto the front shell
        const visorBounce = new THREE.PointLight(0xccff00, 1.1, 3.5, 2);
        visorBounce.position.set(0, 0.4, 1.35);
        scene.add(visorBounce);

        /* ---------------- state ---------------- */
        const raw = { x: 0, y: 0 };
        const s = {
            t: 0,
            px: 0,
            py: 0,
            hover: 0,
            hoverT: 0,
            pulse: 0,
            prevMode: modeRef.current,
            nextBlink: 2.2,
            blinkStart: -10,
        };

        const pose = (t, dt, m) => {
            if (m !== s.prevMode) {
                s.prevMode = m;
                s.pulse = 1;
            }

            // pointer target: follow the user, or look up at the chat window when open
            const tx = m === 'idle' ? raw.x : 0.42;
            const ty = m === 'idle' ? raw.y : -0.5;
            const k = dt > 0 ? 1 - Math.exp(-dt * 7) : 1;
            s.px += (tx - s.px) * k;
            s.py += (ty - s.py) * k;

            const kh = dt > 0 ? 1 - Math.exp(-dt * 9) : 1;
            s.hover += (s.hoverT - s.hover) * kh;
            if (dt > 0) s.pulse *= Math.exp(-dt * 5);

            const hover = s.hover;
            const bob = Math.sin(t * 1.7) * 0.05;
            const lift = hover * 0.07 + (m !== 'idle' ? 0.03 : 0);
            const pop = s.pulse > 0.001 ? Math.sin((1 - s.pulse) * Math.PI) * 0.12 : 0;

            bot.position.y = bob + lift;
            bot.rotation.z = -s.px * 0.05;
            bot.rotation.y = s.px * 0.07;
            bot.scale.setScalar(1 + hover * 0.04 + pop);

            // head
            const swayY = Math.sin(t * 0.6) * 0.08;
            headPivot.rotation.y = s.px * 0.5 + swayY * (1 - hover * 0.5);
            headPivot.rotation.x = s.py * 0.32 + Math.sin(t * 1.1) * 0.02;
            headPivot.rotation.z = -s.px * 0.1;
            headPivot.position.y = 0.38 + Math.sin(t * 1.7 - 0.5) * 0.018;

            // body (secondary motion)
            bodyPivot.rotation.y = s.px * 0.16;
            bodyPivot.rotation.x = s.py * 0.08;
            bodyPivot.position.y = -0.66 + Math.sin(t * 1.7 - 0.8) * 0.012;

            // antenna lag
            antenna.rotation.z = -Math.sin(t * 1.7 - 1.1) * 0.16 - s.px * 0.12;
            antenna.rotation.x = Math.sin(t * 1.3 - 0.4) * 0.08;

            // gyro
            const spin = 0.6 + hover * 2.6 + (m !== 'idle' ? 1.1 : 0);
            gyroSpin.rotation.y = t * spin;
            gyroSpin.position.y = -0.6 + Math.sin(t * 1.7 - 0.9) * 0.025;
            arc.rotation.z = -t * (1.6 + hover * 2.4);
            gyroTilt.rotation.z = 0.13 + Math.sin(t * 1.7 - 1.2) * 0.05 + s.px * 0.06;

            // glow
            glow.position.y = -1.0 + bob * 0.6 + lift * 0.4;
            glowMat.opacity = Math.max(0.15, 0.5 + hover * 0.25 + Math.sin(t * 1.7 + 1.0) * 0.1);
            const gs = 1 + Math.sin(t * 1.7 + 1.0) * 0.06 + hover * 0.12;
            glow.scale.set(1.7 * gs, 0.95 * gs, 1);

            // blink
            if (t > s.nextBlink) {
                s.blinkStart = t;
                s.nextBlink = t + 2.4 + Math.random() * 2.4;
            }
            let blink = 0;
            const bt = (t - s.blinkStart) / 0.18;
            if (bt >= 0 && bt <= 1) blink = Math.sin(bt * Math.PI);

            drawVisor(vctx, t, m, hover, blink);
            visorTex.needsUpdate = true;
        };

        /* ---------------- sizing ---------------- */
        const resize = () => {
            const rect = host.getBoundingClientRect();
            const w = Math.max(1, Math.round(rect.width));
            const h = Math.max(1, Math.round(rect.height));
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        };
        resize();

        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
        ro?.observe(host);
        window.addEventListener('resize', resize);

        /* ---------------- events ---------------- */
        const onPointerMove = (e) => {
            raw.x = (e.clientX / window.innerWidth) * 2 - 1;
            raw.y = (e.clientY / window.innerHeight) * 2 - 1;
        };
        const onEnter = () => { s.hoverT = 1; };
        const onLeave = () => { s.hoverT = 0; };
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        host.addEventListener('pointerenter', onEnter);
        host.addEventListener('pointerleave', onLeave);

        /* ---------------- loop ---------------- */
        const FRAME = 1000 / 30; // 30fps is plenty for an idle character; keeps the page cool
        let raf = null;
        let running = false;
        let last = 0;
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        let reduced = mq.matches;

        const renderStatic = () => {
            if (!reduced) return;
            s.t = 0;
            s.px = 0;
            s.py = 0;
            s.hover = 0;
            pose(0, 0, modeRef.current);
            renderer.render(scene, camera);
        };
        staticRenderRef.current = renderStatic;

        const loop = (now) => {
            if (!running) return;
            raf = requestAnimationFrame(loop);
            if (!last) last = now;
            if (now - last < FRAME) return;
            const dt = Math.min(0.06, (now - last) / 1000);
            last = now;
            s.t += dt;
            pose(s.t, dt, modeRef.current);
            renderer.render(scene, camera);
        };

        const start = () => {
            if (running || reduced || document.hidden) return;
            running = true;
            last = 0;
            raf = requestAnimationFrame(loop);
        };
        const stop = () => {
            running = false;
            if (raf) cancelAnimationFrame(raf);
            raf = null;
        };

        const onVisibility = () => (document.hidden ? stop() : start());
        const onReducedChange = () => {
            reduced = mq.matches;
            if (reduced) {
                stop();
                renderStatic();
            } else {
                start();
            }
        };
        document.addEventListener('visibilitychange', onVisibility);
        mq.addEventListener?.('change', onReducedChange);

        if (reduced) {
            renderStatic();
        } else {
            start();
        }

        /* ---------------- cleanup ---------------- */
        return () => {
            stop();
            staticRenderRef.current = null;
            document.removeEventListener('visibilitychange', onVisibility);
            mq.removeEventListener?.('change', onReducedChange);
            window.removeEventListener('pointermove', onPointerMove);
            host.removeEventListener('pointerenter', onEnter);
            host.removeEventListener('pointerleave', onLeave);
            window.removeEventListener('resize', resize);
            ro?.disconnect();

            scene.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    mats.forEach((m) => {
                        Object.values(m).forEach((v) => {
                            if (v && v.isTexture) v.dispose();
                        });
                        m.dispose();
                    });
                }
            });
            visorTex.dispose();
            glowTex.dispose();
            envRT.dispose();
            renderer.dispose();
            renderer.forceContextLoss?.();
            if (canvas.parentNode === host) host.removeChild(canvas);
        };
    }, [fallback]);

    return (
        <span className="bot3d" ref={hostRef} aria-hidden="true">
            {fallback ? <FallbackBot /> : null}
        </span>
    );
}
