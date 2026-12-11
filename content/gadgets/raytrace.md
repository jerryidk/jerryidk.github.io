+++
title = "rt"
description = "an ASCII ray tracer: one sphere, one moving light, a checkerboard floor, and hard shadows"
weight = 4
template = "gadget.html"
[extra]
script = "raytrace.js"
+++
<pre id="rt" class="gadget-screen"></pre>

Each character casts one primary ray and, at the hit point, one shadow ray toward the light. Brightness is Lambert's `max(0, n·l)` mapped onto a character ramp.
