// A hand-built static ELF64: write(1, "Hello, world!\n", 14); exit(0).
const HELLO_ELF = "f0VMRgIBAQAAAAAAAAAAAAIAPgABAAAA6ABAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAEAAOAADAAAAAAAAAAEAAAAFAAAAAAAAAAAAAAAAAEAAAAAAAAAAQAAAAAAADAEAAAAAAAAMAQAAAAAAAAAQAAAAAAAAAQAAAAYAAAAgAQAAAAAAACABYAAAAAAAIAFgAAAAAAAOAAAAAAAAAE4AAAAAAAAAABAAAAAAAABR5XRkBgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAALgBAAAAvwEAAABIviABYAAAAAAAug4AAAAPBbg8AAAAMf8PBQAAAAAAAAAAAAAAAAAAAAAAAAAASGVsbG8sIHdvcmxkIQo=";
(() => {
  const bytes = Uint8Array.from(atob(HELLO_ELF), c => c.charCodeAt(0));
  const dv = new DataView(bytes.buffer), u64 = o => Number(dv.getBigUint64(o, true));
  const out = document.getElementById('ldview');
  const hex = (n, w = 6) => '0x' + n.toString(16).padStart(w, '0');
  const perm = f => (f & 4 ? 'r' : '-') + (f & 2 ? 'w' : '-') + (f & 1 ? 'x' : '-');
  const dump = (off, len) => { let s = '';
    for (let i = off; i < off + len; i += 16) {
      const row = [...bytes.slice(i, Math.min(i + 16, off + len))];
      s += `  ${hex(i, 4)}  ${row.map(b => b.toString(16).padStart(2, '0')).join(' ').padEnd(48)} ${row.map(b => b > 31 && b < 127 ? String.fromCharCode(b) : '.').join('')}\n`;
    } return s; };
  const entry = u64(0x18), phoff = u64(0x20), phn = dv.getUint16(0x38, true);
  const ph = [...Array(phn)].map((_, i) => { const o = phoff + i * 56;
    return { t: dv.getUint32(o, true), f: dv.getUint32(o + 4, true), off: u64(o + 8), va: u64(o + 16), fs: u64(o + 32), ms: u64(o + 40) }; });
  const loads = ph.filter(p => p.t === 1);
  const steps = [
    () => `\$ ./hello      (${bytes.length} bytes on disk)\n\n[1] execve() reads the ELF header (first 64 bytes)\n` + dump(0, 64) +
      `\n  magic   7f 45 4c 46  "\\x7fELF"\n  class   2  → 64-bit      data 1 → little-endian\n  type    2  → EXEC (fixed addresses, no PIE)\n  machine 0x3e → x86-64\n  entry   ${hex(entry)}\n  phoff   ${phoff}, phnum ${phn}`,
    () => `\n\n[2] ...then the program headers at offset ${phoff}\n  type        perm  offset  vaddr      filesz  memsz\n` +
      ph.map(p => `  ${({1: 'LOAD', 0x6474e551: 'GNU_STACK'}[p.t] || p.t).toString().padEnd(11)} ${perm(p.f)}   ${hex(p.off, 4)}  ${hex(p.va)}   ${String(p.fs).padStart(6)}  ${String(p.ms).padStart(5)}`).join('\n') +
      `\n  no INTERP → static binary, so the kernel jumps straight in with no ld.so involved`,
    () => `\n\n[3] mmap each PT_LOAD (page-aligned)\n` + loads.map(p => {
      const pg = p.va & ~0xfff;
      return `  mmap(${hex(pg)}, 4096, ${perm(p.f)}, file@${hex(p.off & ~0xfff, 4)})` + (p.ms > p.fs ? `\n     └─ ${p.ms - p.fs} bytes past filesz are zeroed → .bss` : '');
    }).join('\n') + `\n  GNU_STACK rw- → the stack is not executable (NX)`,
    () => {
      const [t, d] = loads, msg = new TextDecoder().decode(bytes.slice(d.off, d.off + d.fs));
      const row = (addr, txt, note = '') => `  ${addr === null ? ' '.repeat(8) : hex(addr)} │ ${txt.padEnd(20)}│ ${note}\n`;
      const top = (addr, p) => `  ${hex(addr)} ┌${'─'.repeat(16)} ${p} ┐\n`, bot = `  ${' '.repeat(8)} └${'─'.repeat(21)}┘\n`;
      return `\n\n[4] virtual memory now looks like (one box per 4 KiB page):\n` +
        top(d.va & ~0xfff, 'rw-') + row(d.va, `"${msg.trimEnd()}\\n"`, '.data') + row(d.va + d.fs, '00 00 00 ...', '.bss') + bot +
        `             ...\n` +
        top(t.va, 'r-x') + row(null, 'ELF hdr + phdrs') + row(entry, 'code  ← entry', '.text') + bot;
    },
    () => `\n\n[5] set rip = ${hex(entry)}, rsp = top of a fresh stack, and run\n` + dump(entry - loads[0].va, 0x24) +
      `\n  b8 01 00 00 00            mov  eax, 1        ; SYS_write\n  bf 01 00 00 00            mov  edi, 1        ; fd = stdout\n  48 be 20 01 60 00 ..      mov  rsi, ${hex(loads[1].va)}\n  ba 0e 00 00 00            mov  edx, 14\n  0f 05                     syscall\n  b8 3c 00 00 00            mov  eax, 60       ; SYS_exit\n  31 ff                     xor  edi, edi\n  0f 05                     syscall`,
    () => `\n\nHello, world!\n\$ echo \$?\n0`,
  ];
  let i = 0;
  const next = () => { if (i < steps.length) out.textContent += steps[i++](); };
  document.getElementById('ld-next').onclick = next;
  document.getElementById('ld-reset').onclick = () => { i = 0; out.textContent = ''; next(); };
  next();
})();
