// x86-64 4-level paging: 9 bits per level + 12-bit offset; bits 63..48 sign-extend bit 47.
(() => {
  const inp = document.getElementById('va'), out = document.getElementById('walk');
  const lv = [['PML4', 39], ['PDPT', 30], ['PD', 21], ['PT', 12]];
  function run() {
    let v; try { v = BigInt(inp.value.trim()); } catch { out.textContent = 'parse error'; return; }
    v &= (1n << 64n) - 1n;
    const hi = v >> 47n, canon = hi === 0n || hi === 0x1ffffn;
    const bin = v.toString(2).padStart(64, '0');
    let s = `va      = 0x${v.toString(16).padStart(16, '0')}\n`;
    s += `bits    = ${bin.slice(0,16)} ${bin.slice(16,25)} ${bin.slice(25,34)} ${bin.slice(34,43)} ${bin.slice(43,52)} ${bin.slice(52)}\n`;
    s += `          sign-ext         pml4      pdpt      pd        pt        offset\n\n`;
    s += `canonical: ${canon ? 'yes' : 'NO → #GP'}   half: ${hi ? 'kernel (upper)' : 'user (lower)'}\n\n`;
    s += 'CR3\n';
    lv.forEach(([n, sh], k) => {
      const idx = Number((v >> BigInt(sh)) & 0x1ffn);
      s += `${'  '.repeat(k)}└─ ${n.padEnd(5)}[${String(idx).padStart(3)}]  entry @ +0x${(idx * 8).toString(16).padStart(3, '0')}\n`;
    });
    s += `${'  '.repeat(4)}└─ offset 0x${(v & 0xfffn).toString(16).padStart(3, '0')} into 4 KiB frame\n`;
    out.textContent = s;
  }
  inp.addEventListener('input', run); run();
})();
