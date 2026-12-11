+++
title = "x86 frontend"
description = "a tiny x86-64 CPU: watch raw bytes get fetched, length-decoded, split into fields, turned into µops, and executed"
weight = 5
template = "gadget.html"
[extra]
script = "frontend.js"
+++
<p><button id="fe-step" class="gadget-btn">step</button> <button id="fe-run" class="gadget-btn">run</button> <button id="fe-reset" class="gadget-btn">reset</button>
<span class="mono dim legend"><span class="f-rex">REX</span> <span class="f-op">opcode</span> <span class="f-modrm">ModRM</span> <span class="f-imm">imm/rel</span></span></p>
<pre id="fe" class="gadget-screen fe"></pre>

The program sums 5+4+3+2+1 in a loop and exits with the result (`echo $?` → 15). x86 instructions are 1–15 bytes long, so the front end cannot tell where an instruction ends until it has read the prefixes, the opcode and, when present, the ModRM byte. That length-decode step is the main reason x86 decoders are expensive, and why real cores cache decoded µops.

The emulator understands only the 7 encodings in this program: `xor`/`add`/`mov r/m,r` (ModRM, register form), `mov r32,imm32`, `dec r/m32` (`FF /1`), `jnz rel8`, and `syscall`.
