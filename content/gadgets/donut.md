+++
title = "donut.c"
description = "a spinning ASCII torus: rotation matrices, a z-buffer, and a luminance ramp"
weight = 1
template = "gadget.html"
[extra]
script = "donut.js"
+++
<pre id="donut" class="gadget-screen"></pre>

A torus is swept, rotated about two axes, projected, and shaded by its surface normal using the ramp `.,-~:;=!*#$@`. The whole renderer is a z-buffer written into a character grid.
