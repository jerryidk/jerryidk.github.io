(() => {
  const el = document.getElementById('rt'), W = 72, H = 30, ramp = ' .:-=+*#%@';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const norm = a => { const l = Math.hypot(...a); return [a[0]/l, a[1]/l, a[2]/l]; };
  const C = [0, 0, 4], R = 1.2, FLOOR = -1.2;
  function hitSphere(o, d) {
    const oc = sub(o, C), b = dot(oc, d), c = dot(oc, oc) - R*R, h = b*b - c;
    if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 1e-3 ? t : Infinity;
  }
  function hitFloor(o, d) { if (d[1] >= 0) return Infinity; const t = (FLOOR - o[1]) / d[1]; return t > 1e-3 ? t : Infinity; }
  let time = 0;
  function frame() {
    const L = [3*Math.cos(time), 3, 4 + 3*Math.sin(time)];
    let s = '';
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const d = norm([(x - W/2) / W * 2, -(y - H/2) / H * 2 * 0.55, 1]), o = [0, 0, 0];
        const ts = hitSphere(o, d), tf = hitFloor(o, d), t = Math.min(ts, tf);
        if (t === Infinity) { s += ' '; continue; }
        const p = [o[0]+d[0]*t, o[1]+d[1]*t, o[2]+d[2]*t];
        const n = ts < tf ? norm(sub(p, C)) : [0, 1, 0];
        const l = norm(sub(L, p));
        let b = Math.max(0, dot(n, l));
        if (ts >= tf) { b *= ((Math.floor(p[0]) + Math.floor(p[2])) & 1) ? 0.9 : 0.45; if (p[2] > 14) { s += ' '; continue; } }
        if (hitSphere(p, l) < Math.hypot(...sub(L, p))) b *= 0.15;   // shadow ray
        s += ramp[Math.min(ramp.length - 1, (b * ramp.length) | 0)];
      }
      s += '\n';
    }
    el.textContent = s; time += 0.03;
    if (!still) requestAnimationFrame(frame);
  }
  frame();
})();
