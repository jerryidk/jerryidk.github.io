// ASCII torus: sweep a circle around an axis, rotate by A and B, project, shade by normal.
(() => {
  const el = document.getElementById('donut'), W = 64, H = 26, ramp = '.,-~:;=!*#$@';
  let A = 0, B = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame() {
    const out = new Array(W * H).fill(' '), z = new Float32Array(W * H);
    const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
    for (let t = 0; t < 6.28; t += 0.07) {           // around the tube
      const ct = Math.cos(t), st = Math.sin(t);
      for (let p = 0; p < 6.28; p += 0.02) {         // around the ring
        const cp = Math.cos(p), sp = Math.sin(p);
        const cx = 2 + ct, cy = st;                  // R=2, r=1
        const x = cx * (cB * cp + sA * sB * sp) - cy * cA * sB;
        const y = cx * (sB * cp - sA * cB * sp) + cy * cA * cB;
        const ooz = 1 / (5 + cA * cx * sp + cy * sA);
        const xp = (W / 2 + 30 * ooz * x) | 0, yp = (H / 2 - 15 * ooz * y) | 0;
        const L = cp * ct * sB - cA * ct * sp - sA * st + cB * (cA * st - ct * sA * sp);
        const i = xp + W * yp;
        if (yp >= 0 && yp < H && xp >= 0 && xp < W && ooz > z[i]) {
          z[i] = ooz; out[i] = ramp[Math.max(0, (L * 8) | 0)];
        }
      }
    }
    let s = ''; for (let r = 0; r < H; r++) s += out.slice(r * W, r * W + W).join('') + '\n';
    el.textContent = s; A += 0.04; B += 0.02;
    if (!still) requestAnimationFrame(frame);
  }
  frame();
})();
