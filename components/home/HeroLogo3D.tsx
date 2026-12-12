"use client";

import { useEffect, useRef } from "react";

type Vec3 = [number, number, number];
type Mat3 = [Vec3, Vec3, Vec3];

const PHI = (1 + Math.sqrt(5)) / 2;

const VERTICES: Vec3[] = [
  [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
  [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
  [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1],
];

const EDGES: [number, number][] = (() => {
  const edges: [number, number][] = [];
  for (let i = 0; i < VERTICES.length; i++) {
    for (let j = i + 1; j < VERTICES.length; j++) {
      const [a, b] = [VERTICES[i], VERTICES[j]];
      const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      if (Math.abs(d - 4) < 1e-6) edges.push([i, j]);
    }
  }
  return edges;
})();

const FACES: { idx: [number, number, number]; normal: Vec3 }[] = (() => {
  const linked = (i: number, j: number) => EDGES.some(([a, b]) => (a === i && b === j) || (a === j && b === i));
  const faces: { idx: [number, number, number]; normal: Vec3 }[] = [];
  for (const [i, j] of EDGES) {
    for (let k = j + 1; k < VERTICES.length; k++) {
      if (!linked(i, k) || !linked(j, k)) continue;
      const [a, b, c] = [VERTICES[i], VERTICES[j], VERTICES[k]];
      const n: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      const len = Math.hypot(...n);
      const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const cross: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const outward = cross[0] * n[0] + cross[1] * n[1] + cross[2] * n[2] > 0;
      faces.push({ idx: outward ? [i, j, k] : [i, k, j], normal: [n[0] / len, n[1] / len, n[2] / len] });
    }
  }
  return faces;
})();

const RADIUS = Math.hypot(1, PHI);

const FACE_LIGHT: Vec3 = [255, 241, 241];
const FACE_SHADE: Vec3 = [196, 150, 158];
const LINE = "#0b0d12";
const LIGHT = (() => {
  const l: Vec3 = [-0.45, 0.6, 0.66];
  const len = Math.hypot(...l);
  return l.map((x) => x / len) as Vec3;
})();

const rotAxis = ([x, y, z]: Vec3, t: number): Mat3 => {
  const c = Math.cos(t), s = Math.sin(t), k = 1 - c;
  return [
    [c + x * x * k, x * y * k - z * s, x * z * k + y * s],
    [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
    [z * x * k - y * s, z * y * k + x * s, c + z * z * k],
  ];
};

const orthonormalize = (m: Mat3): Mat3 => {
  const norm = (v: Vec3): Vec3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
  const r0 = norm(m[0]);
  const d = r0[0] * m[1][0] + r0[1] * m[1][1] + r0[2] * m[1][2];
  const r1 = norm([m[1][0] - d * r0[0], m[1][1] - d * r0[1], m[1][2] - d * r0[2]]);
  const r2: Vec3 = [r0[1] * r1[2] - r0[2] * r1[1], r0[2] * r1[0] - r0[0] * r1[2], r0[0] * r1[1] - r0[1] * r1[0]];
  return [r0, r1, r2];
};

const spinAxis = (t: number): Vec3 => {
  const a: Vec3 = [0.75 * Math.sin(t * 0.19), 1, 0.6 * Math.sin(t * 0.13 + 1.7)];
  const len = Math.hypot(...a);
  return [a[0] / len, a[1] / len, a[2] / len];
};

const mul = (m: Mat3, v: Vec3): Vec3 => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

const matMul = (a: Mat3, b: Mat3): Mat3 =>
  [0, 1, 2].map((r) =>
    [0, 1, 2].map((c) => a[r][0] * b[0][c] + a[r][1] * b[1][c] + a[r][2] * b[2][c])
  ) as Mat3;

const rotX = (t: number): Mat3 => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]];
const rotY = (t: number): Mat3 => [[Math.cos(t), 0, Math.sin(t)], [0, 1, 0], [-Math.sin(t), 0, Math.cos(t)]];
const rotZ = (t: number): Mat3 => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]];

const REST: Mat3 = (() => {
  const [a, b, c] = [VERTICES[0], VERTICES[1], VERTICES[8]];
  const n: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const toZ = matMul(rotX(Math.atan2(n[1], Math.hypot(n[0], n[2]))), rotY(-Math.atan2(n[0], n[2])));
  const top = VERTICES.map((v) => mul(toZ, v)).reduce((best, p) => (p[1] > best[1] ? p : best));
  return matMul(rotZ(Math.PI / 2 - Math.atan2(top[1], top[0])), toZ);
})();

const BASE_SPEED = 0.16;
const SCROLL_BOOST = 7;
const ENTRANCE_SPIN = 5;

export default function HeroLogo3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hero = canvas.closest("section");

    let size = 0;
    let orientation: Mat3 = REST;
    let clock = 0;
    let speed = reduced ? 0 : BASE_SPEED;
    let impulse = reduced ? 0 : ENTRANCE_SPIN;
    let lastScroll = window.scrollY;
    let last = performance.now();
    let frame = 0;
    let visible = true;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const m = orientation;
      const camera = 7;
      const scale = (size * 0.36) / (RADIUS * camera / (camera - RADIUS));
      const lift = reduced ? 0 : Math.sin(clock * 0.9);
      const cy = size * (0.42 - 0.02 * lift);
      const pts = VERTICES.map((v) => {
        const p = mul(m, v);
        const f = camera / (camera - p[2]);
        return { x: size / 2 + p[0] * f * scale, y: cy - p[1] * f * scale, z: p[2] };
      });

      const dpr = canvas.width / size;

      const xs = pts.map((p) => p.x);
      const width = (Math.max(...xs) - Math.min(...xs)) * (0.62 - 0.05 * lift);
      const floorY = size * 0.84;
      const strength = 1 - 0.25 * lift;
      ctx.save();
      ctx.translate((size / 2) * dpr, floorY * dpr);
      ctx.scale(1, 0.18);
      const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, width * dpr);
      pool.addColorStop(0, `rgb(${FACE_SHADE.join(" ")} / ${(0.16 * strength).toFixed(3)})`);
      pool.addColorStop(0.45, `rgb(${FACE_SHADE.join(" ")} / ${(0.06 * strength).toFixed(3)})`);
      pool.addColorStop(1, `rgb(${FACE_SHADE.join(" ")} / 0)`);
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(0, 0, width * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(size * 0.018, 2) * dpr;
      ctx.strokeStyle = LINE;

      for (const { idx, normal } of FACES) {
        const n = mul(m, normal);
        const [a, b, c] = idx.map((i) => pts[i]);
        const center = mul(m, [
          (VERTICES[idx[0]][0] + VERTICES[idx[1]][0] + VERTICES[idx[2]][0]) / 3,
          (VERTICES[idx[0]][1] + VERTICES[idx[1]][1] + VERTICES[idx[2]][1]) / 3,
          (VERTICES[idx[0]][2] + VERTICES[idx[1]][2] + VERTICES[idx[2]][2]) / 3,
        ]);
        const facing = -n[0] * center[0] - n[1] * center[1] + n[2] * (camera - center[2]);
        if (facing <= 0) continue;

        const lambert = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        const t = 0.15 + 0.85 * lambert;
        const rgb = FACE_SHADE.map((lo, i) => Math.round(lo + (FACE_LIGHT[i] - lo) * t));
        ctx.fillStyle = `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]})`;

        ctx.beginPath();
        ctx.moveTo(a.x * dpr, a.y * dpr);
        ctx.lineTo(b.x * dpr, b.y * dpr);
        ctx.lineTo(c.x * dpr, c.y * dpr);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const scrollY = window.scrollY;
      const scrolled = Math.abs(scrollY - lastScroll);
      lastScroll = scrollY;

      const heroHeight = hero?.offsetHeight || window.innerHeight;
      const progress = Math.min(Math.max(scrollY / heroHeight, 0), 1);

      impulse = Math.min(impulse + scrolled * 0.004, 4) * Math.exp(-dt * 2.2);
      const target = BASE_SPEED * (1 + SCROLL_BOOST * progress) + impulse;
      speed += (target - speed) * (1 - Math.exp(-dt * 4));
      clock += dt;
      orientation = orthonormalize(matMul(rotAxis(spinAxis(clock), speed * dt), orientation));

      draw();
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduced || frame || !visible || document.hidden) return;
      last = performance.now();
      lastScroll = window.scrollY;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const resize = () => {
      size = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      draw();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    intersection.observe(canvas);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    resize();
    canvas.dataset.ready = "true";
    start();

    return () => {
      stop();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="hero-logo-3d aspect-square w-full"
    />
  );
}
