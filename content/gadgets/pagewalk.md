+++
title = "pagewalk"
description = "split an x86-64 virtual address into its 4-level page-table indices"
weight = 2
template = "gadget.html"
[extra]
script = "pagewalk.js"
+++
<input id="va" class="gadget-input" value="0xffff888012345678" spellcheck="false">
<pre id="walk" class="gadget-screen"></pre>

The MMU walks CR3 → PML4 → PDPT → PD → PT. Each level is indexed by 9 bits, and the low 12 bits are the page offset. Bits 63..48 must be a sign extension of bit 47, or the address is non-canonical and triggers a #GP.
