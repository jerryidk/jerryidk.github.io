+++
title = "ld.so"
description = "watch a 302-byte hello-world ELF get loaded into memory, one step at a time"
weight = 3
template = "gadget.html"
[extra]
script = "loader.js"
+++
<p><button id="ld-next" class="gadget-btn">next step →</button> <button id="ld-reset" class="gadget-btn">reset</button></p>
<pre id="ldview" class="gadget-screen"></pre>

The binary is real: a static x86-64 executable with no libc, no sections and no interpreter. It is two `write`/`exit` syscalls built by hand, and it runs on Linux. The kernel's `execve` only reads the **program headers**: each `PT_LOAD` becomes an `mmap` with the segment's permissions, and the part of a segment beyond its file size is zero-filled (`.bss`).
