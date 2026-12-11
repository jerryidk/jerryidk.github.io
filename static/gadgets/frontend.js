(() => {
  // loop: sum 5..1, exit(sum)
  const CODE = [
    0x31, 0xc0,                   // xor  eax, eax
    0xb9, 0x05, 0, 0, 0,          // mov  ecx, 5
    0x01, 0xc8,                   // loop: add eax, ecx
    0xff, 0xc9,                   // dec  ecx
    0x75, 0xfa,                   // jnz  loop
    0x48, 0x89, 0xc7,             // mov  rdi, rax
    0xb8, 0x3c, 0, 0, 0,          // mov  eax, 60
    0x0f, 0x05,                   // syscall
  ];
  const BASE = 0x401000, R64 = ['rax','rcx','rdx','rbx','rsp','rbp','rsi','rdi'], R32 = R64.map(r => 'e' + r.slice(1));
  const el = document.getElementById('fe'); let st, timer;
  const h2 = b => b.toString(16).padStart(2, '0'), hx = n => '0x' + n.toString(16);
  const reset = () => { clearInterval(timer); timer = null;
    st = { rip: BASE, r: Array(8).fill(0), zf: 0, n: 0, done: false, log: [] }; render(null); };

  function decode(pc) {
    const at = i => CODE[pc - BASE + i]; let i = 0; const f = [];
    let rex = 0; if ((at(0) & 0xf0) === 0x40) { rex = at(0); f.push(['rex', 1, `REX=${h2(rex)}  W=${(rex >> 3) & 1}`]); i++; }
    const W = (rex >> 3) & 1, RN = W ? R64 : R32, op = at(i);
    const modrm = () => { const m = at(i); f.push(['modrm', 1, `ModRM=${h2(m)}  mod=${m >> 6} reg=${(m >> 3) & 7} rm=${m & 7}`]); i++; return m; };
    let d;
    if (op === 0x0f && at(i + 1) === 0x05) { f.push(['op', 2, 'opcode 0F 05 (2-byte map)']); i += 2;
      d = { asm: 'syscall', uops: ['trap → kernel, rax = syscall nr'], ex: s => { s.done = true; } };
    } else if (op >= 0xb8 && op <= 0xbf) { const r = op - 0xb8; f.push(['op', 1, `opcode B8+r, r=${r}`]); i++;
      const imm = at(i) | at(i+1) << 8 | at(i+2) << 16 | at(i+3) << 24; f.push(['imm', 4, `imm32=${imm}`]); i += 4;
      d = { asm: `mov  ${R32[r]}, ${imm}`, uops: [`${R32[r]} ← ${imm}`], ex: s => { s.r[r] = imm >>> 0; } };
    } else if ([0x31, 0x01, 0x89].includes(op)) { f.push(['op', 1, `opcode ${h2(op).toUpperCase()} /r`]); i++;
      const m = modrm(), rg = (m >> 3) & 7, rm = m & 7, mask = v => W ? v : v >>> 0;
      const [name, fn] = { 0x31: ['xor', (a, b) => a ^ b], 0x01: ['add', (a, b) => a + b], 0x89: ['mov', (a, b) => b] }[op];
      d = { asm: `${name.padEnd(4)} ${RN[rm]}, ${RN[rg]}`, uops: [`${RN[rm]} ← ${name}(${RN[rm]}, ${RN[rg]})` + (op !== 0x89 ? ', set flags' : '')],
        ex: s => { const v = mask(fn(s.r[rm], s.r[rg])); s.r[rm] = v; if (op !== 0x89) s.zf = +(v === 0); } };
      if (op === 0x31 && rm === rg) d.uops = [`zero idiom: ${RN[rm]} ← 0 (handled at rename, no ALU)`];
    } else if (op === 0xff) { f.push(['op', 1, 'opcode FF (group 5)']); i++;
      const m = modrm(), rm = m & 7;
      d = { asm: `dec  ${RN[rm]}`, uops: [`${RN[rm]} ← ${RN[rm]} - 1, set flags`], ex: s => { s.r[rm] = (s.r[rm] - 1) >>> 0; s.zf = +(s.r[rm] === 0); } };
    } else if (op === 0x75) { f.push(['op', 1, 'opcode 75 (jcc short)']); i++;
      const rel = (at(i) << 24) >> 24; f.push(['imm', 1, `rel8=${rel}`]); i++;
      const tgt = pc + i + rel;
      d = { asm: `jnz  ${hx(tgt)}`, uops: [`if !ZF: rip ← rip + ${rel}  (predicted: taken, backward)`], ex: s => { if (!s.zf) s.next = tgt; } };
    } else throw new Error('unknown opcode ' + h2(op));
    return { ...d, len: i, fields: f };
  }

  function render(d) {
    const off = st.rip - BASE;
    let s = '<b>FETCH</b>   16-byte window @ ' + hx(st.rip) + '\n        ';
    for (let k = 0; k < 16; k++) {
      const b = CODE[off + k]; if (b === undefined) { s += '.. '; continue; }
      let cls = '', p = 0;
      if (d) for (const [c, n] of d.fields) { if (k >= p && k < p + n) cls = 'f-' + c; p += n; }
      s += `<span class="${cls}">${h2(b)}</span> `;
    }
    if (d) {
      s += `\n\n<b>LENGTH</b>  ${d.fields.map(([c, n]) => `<span class="f-${c}">${c}:${n}</span>`).join(' + ')} = ${d.len} bytes\n`;
      s += '\n<b>DECODE</b>  ' + d.fields.map(([c, , t]) => `<span class="f-${c}">${t}</span>`).join('\n        ') + `\n        → <b>${d.asm}</b>\n`;
      s += '\n<b>µOPS</b>    ' + d.uops.join('\n        ') + '\n';
    } else s += '\n\n(press step)\n';
    s += '\n<b>REGS</b>    ' + R64.map((r, k) => `${r}=${st.r[k]}`).filter((_, k) => [0, 1, 7].includes(k)).join('  ') + `  ZF=${st.zf}  rip=${hx(st.rip)}  retired=${st.n}\n`;
    s += '\n<b>TRACE</b>\n' + st.log.slice(-8).map(l => '  ' + l).join('\n');
    if (st.done) s += `\n\n<b>exit(${st.r[7]})</b>  → $ echo $?  ${st.r[7]}`;
    el.innerHTML = s;
  }

  function step() {
    if (st.done) { clearInterval(timer); timer = null; return; }
    const d = decode(st.rip); st.next = st.rip + d.len; d.ex(st);
    st.log.push(`${hx(st.rip)}  ${CODE.slice(st.rip - BASE, st.rip - BASE + d.len).map(h2).join(' ').padEnd(16)} ${d.asm}`);
    const shown = st.rip; st.n++;
    render(d); st.rip = st.next;
    el.innerHTML = el.innerHTML.replace(`rip=${hx(shown)}`, `rip=${hx(shown)} → ${hx(st.rip)}`);
  }
  document.getElementById('fe-step').onclick = step;
  document.getElementById('fe-run').onclick = () => { if (!timer) timer = setInterval(step, 600); };
  document.getElementById('fe-reset').onclick = reset;
  reset();
})();
