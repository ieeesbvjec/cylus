(() => {
  const map = document.getElementById('glass-map');
  const canvas = document.getElementById('ribbon');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // Paired outer and inner edges of the visible ribbon, followed by depth.
  // Its return behind the wordmark is occluded. The map holds just the glass,
  // including the reflections of the type where it passes in front.
  const sections = [
    [682, 303, 650, 360, -112], [592, 259, 577, 299, -94],
    [502, 221, 497, 267, -80], [408, 195, 411, 250, -61],
    [342, 188, 369, 250, -48], [288, 194, 344, 256, -32],
    [247, 213, 330, 265, -16], [227, 253, 323, 283, 0],
    [238, 301, 333, 314, 18], [284, 360, 380, 369, 32],
    [378, 434, 460, 428, 52], [503, 508, 567, 490, 71],
    [645, 580, 678, 537, 92], [796, 645, 802, 579, 111],
    [934, 691, 925, 607, 129], [1052, 706, 1038, 609, 144],
    [1177, 688, 1140, 579, 148], [1285, 632, 1233, 522, 144],
    [1370, 550, 1304, 457, 130], [1434, 443, 1353, 385, 109],
    [1460, 343, 1372, 325, 84], [1443, 256, 1361, 272, 56],
    [1379, 198, 1317, 240, 16], [1281, 180, 1244, 228, -14],
    [1160, 198, 1141, 244, -45], [1024, 244, 1015, 288, -78],
    [934, 290, 918, 340, -106], [860, 323, 818, 404, -131]
  ];

  // Each cross-section has its own local coordinates: s measures distance
  // along the strip, v runs from the outside edge (-1) to the inside (+1).
  function buildSpine() {
    const rows = 24 * (sections.length - 1);
    const spine = [];
    let distance = 0, lastX, lastY;
    for (let i = 0; i <= rows; i++) {
      const k = Math.min(Math.floor(i / 24), sections.length - 2);
      const t = i / 24 - k;
      const [ax, ay, bx, by, depth] = sections[k].map((b, j) => {
        const a = sections[Math.max(0, k - 1)][j], c = sections[k + 1][j];
        const d = sections[Math.min(k + 2, sections.length - 1)][j];
        return b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*b - a - 3*c + d)));
      });
      const cx = (ax + bx) / 2, cy = (ay + by) / 2;
      if (i) distance += Math.hypot(cx - lastX, cy - lastY);
      lastX = cx;
      lastY = cy;
      spine.push({ cx, cy, depth, s: distance, rx: (bx-ax)/2, ry: (by-ay)/2 });
    }
    for (let i = 0; i <= rows; i++) {
      const a = spine[Math.max(0,i-2)], b = spine[Math.min(rows,i+2)];
      const length = Math.hypot(b.cx-a.cx, b.cy-a.cy);
      spine[i].nx = (b.cy-a.cy)/length;
      spine[i].ny = (a.cx-b.cx)/length;
    }
    return spine;
  }

  // Project onto the measured strip, not the rectangular canvas. Re-use the
  // same projection to attach the dotted SVG path to the moving glass.
  function project(spine, x, y) {
    let best = 24 * 24, hit = null;
    for (const {cx,cy,s,rx,ry} of spine) {
      const dx = x-cx, dy = y-cy;
      if (Math.abs(dx) > 100 || Math.abs(dy) > 100) continue;
      const v = (dx*rx + dy*ry) / (rx*rx + ry*ry);
      const edge = Math.max(-1, Math.min(1, v));
      const d2 = (dx-rx*edge)**2 + (dy-ry*edge)**2;
      if (d2 < best) {
        best = d2;
        hit = {s, v};
      }
    }
    return hit;
  }

  function buildMesh(spine) {
    const vertices = [], indices = [];
    const route = document.getElementById('route');
    const length = route.getTotalLength();
    const samples = [];
    for (let l = 0; l <= length; l += 2) {
      const p = route.getPointAtLength(l);
      const sample = project(spine,p.x,p.y);
      if (sample && (!samples.length || sample.s > samples.at(-1).s)) {
        samples.push({...sample,l});
      }
    }

    // Two independent banks share a seam at rest. Their vertices separate
    // under the pointer, leaving real space through to the text underneath.
    const columns = 18;
    for (const side of [-1,1]) {
      let k = 1;
      for (const [i,row] of spine.entries()) {
        const {cx,cy,depth,s,rx,ry,nx,ny} = row;
        while (k < samples.length-1 && samples[k].s < s) k++;
        const a = samples[k-1], b = samples[k];
        const t = Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s)));
        const line = a.v + (b.v-a.v)*t;
        const travel = a.l + (b.l-a.l)*t + Math.min(0,s-a.s) + Math.max(0,s-b.s);
        for (let j = 0; j <= columns; j++) {
          const n = vertices.length / 12;
          vertices.push(cx,cy,depth,s, rx,ry,nx,ny, side,j/columns,travel,line);
          if (i && j) {
            indices.push(n-columns-2, n-columns-1, n, n, n-1, n-columns-2);
          }
        }
      }
    }
    return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), length };
  }

  const vertex = `#version 300 es
    layout(location=0) in vec4 spine;
    layout(location=1) in vec4 rail;
    layout(location=2) in vec4 strip;
    uniform float time;
    uniform vec2 tilt;
    uniform vec3 cut;
    out vec2 uv;
    out vec2 coord;
    out vec3 normal;
    out float swell;
    out vec3 lip;
    out vec3 signal;
    out vec2 rimUV;
    const vec2 size = vec2(1260., 546.);
    void main(){
      float s = spine.w, side = strip.x;
      vec2 across = normalize(rail.xy);
      float halfWidth = max(10.,dot(rail.xy,rail.zw));
      float along = s - cut.x;
      float reach = 84. + halfWidth*.63;
      float taper = max(0.,1.-pow(abs(along)/reach,2.));
      float pinEnds = smoothstep(37.,105.,s);
      if (spine.z < -60. && spine.x > 800.) pinEnds = smoothstep(884.,968.,spine.x);
      float opening = cut.z * taper*taper * pinEnds;
      // At both tips the seam converges on the original dotted line.
      // Keeping one lane in each half avoids either lane crossing the gap.
      float fork = (1.-smoothstep(.08,1.22,abs(along)/reach)) * pinEnds;
      float seam = mix(strip.w,cut.y,fork*smoothstep(0.,.42,cut.z));
      float v = mix(seam, side*(1.+9./length(rail.xy)),strip.y);
      vec2 p = spine.xy + rail.xy*v;
      float z = spine.z + 21.*sqrt(max(0.,1.-v*v));

      // Divert each bank around the opening. The inner lip moves the most,
      // compressing the glass at the rim and displacing the outer contour.
      float dist = abs(v-seam)*halfWidth;
      float wavelet = sin(along*.065 - time*4.);
      float gap = opening * (20. + .22*halfWidth + 1.35*wavelet);
      float spread = gap / (1. + dist/55.);
      lip = vec3(dist + spread - gap, opening, side);
      vec2 lanes = mix(vec2(seam),vec2(-1.,1.),.38*fork*cut.z);
      signal = vec3(strip.z,(v - lanes)*halfWidth);

      // Keep the star and the two places that disappear under the letters pinned.
      float pin = smoothstep(12., 120., length(p - vec2(1399.,385.)));
      pin *= smoothstep(20., 160., s);
      if (z < -60. && p.x > 800.) pin = smoothstep(870.,1020.,p.x);
      float wave = sin(.0085*s - 1.42*time) + .42*sin(.014*s - 2.08*time);
      float roll = .14 * sin(.006*s - time*1.1) + tilt.x * .15;
      float angle = asin(clamp(v,-.999,.999)) + roll;
      angle -= side * 1.35 * sqrt(opening) * exp(-.105 * lip.x);
      normal = vec3(across * sin(angle),cos(angle));
      swell = wave * pin;
      vec2 offset = across * (2.8 * swell + v * 1.6 * pin * sin(.01*s - time));
      offset += tilt * z * .037 * pin;
      offset = offset*(1.-opening*.8) + side*rail.zw*spread;
      uv = (p - vec2(212.,170.)) / size;
      rimUV = (spine.xy + rail.xy*side*(.97-.023*lip.x) - vec2(212.,170.)) / size;
      coord = vec2(s,v);
      vec2 screen = (2.*(p + offset - vec2(842.,443.))) / (size + 80.);
      gl_Position = vec4(screen.x, -screen.y, -z/300., 1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    uniform sampler2D glass;
    uniform float time;
    uniform vec2 tilt;
    uniform float routeLength;
    in vec2 coord;
    in vec2 uv;
    in vec3 normal;
    in float swell;
    in vec3 lip;
    in vec3 signal;
    in vec2 rimUV;
    out vec4 color;
    void main(){
      vec3 n = normalize(normal);
      float s = coord.x, v = coord.y;
      float band = 1. - smoothstep(.5, .98, abs(v));
      float rim = smoothstep(0.,.28,lip.y);
      vec2 bend = n.xy * (1.6 * swell * band + 6.*rim*exp(-.13*lip.x)) / vec2(1260.,546.);
      vec4 base = texture(glass, uv + bend);
      if (base.a < .002) discard;
      vec3 viewDir = normalize(vec3(.22 * tilt, 1.));
      float fresnel = pow(1. - max(0., dot(n,viewDir)), 3.);
      // A moving strip light refracts through the middle and catches the rims.
      float phase = .012*s - 2.18*time + v*.64 + tilt.x;
      float sweep = pow(.5 + .5*cos(phase), 24.);
      float shine = pow(.5 + .5*cos(phase - .13), 120.);
      float line = sin(.016*s - time*2.4 + v*15.);
      vec3 reflected = reflect(-viewDir,n);
      float specular = pow(max(dot(reflected,normalize(vec3(-.3,-.8,.57))),0.),26.);
      vec3 light = vec3(.78,.92,1.) * (specular * .5 + fresnel * .14);
      light += vec3(.82,.95,1.) * (sweep * .26 + shine * .35 + max(0.,line)*sweep*.4);
      vec3 tint = mix(vec3(.99,.97,.955),vec3(.945,.975,1.),.5 + .5*sin(phase));
      vec3 lit = mix(base.rgb, base.rgb * tint, band*.68);
      lit += (.74 - .61*lit) * light;
      // Fold the existing chrome reflections onto each newly exposed face.
      float edge = lip.x;
      float caustic = .5 + .5*cos(.082*s - 4.*time + lip.z);
      vec4 mirror = texture(glass,rimUV + bend*.46);
      lit = mix(lit, mirror.rgb, rim*mirror.a*.85*exp(-.085*edge));
      float ink = exp(-edge*edge*.58) + .48*exp(-.46*pow(abs(edge-4.-caustic),2.));
      lit = mix(lit,vec3(.045,.104,.17),ink*rim*.87);
      lit += rim * vec3(.72,.88,1.) * (.66*exp(-pow(abs(edge-2.3),2.))
              + .36*caustic*exp(-.084*pow(abs(edge-8.),2.)));

      // Dots are evaluated in material coordinates and travel down both
      // branches continuously, even when the pointer stops moving.
      float acrossLine = min(abs(signal.y),abs(signal.z));
      float phaseDot = mod(signal.x - time*26.52 + 4.475,8.95)-4.475;
      float d = length(vec2(acrossLine,phaseDot));
      float aa = clamp(fwidth(d)*.5,.38,1.55);
      float radius = 2.1 + .68*smoothstep(.8,1.55,aa);
      float dotAlpha = 1.-smoothstep(radius-aa,radius+aa,d);
      float thread = .57*(1.-smoothstep(.1,.92,acrossLine));
      float mask = smoothstep(0.,156.,signal.x)*(1.-smoothstep(routeLength-5.,routeLength,signal.x));
      lit = mix(lit,vec3(.79,.02,.019), max(dotAlpha,thread)*mask*.95);
      color = vec4(lit, base.a);
    }`;

  function trackPointer(spine) {
    let last, hover, peak;
    let s = 0, v = 0, amplitude = 0;
    const dialog = document.querySelector('dialog');
    const poster = canvas.closest('.poster');
    function clear() {
      last = hover = peak = null;
      poster.classList.remove('over-glass');
    }
    function move(event) {
      if (dialog.open || motion.matches || event.target.closest?.('button')) {
        clear();
        return;
      }
      const rect = map.getBoundingClientRect();
      const x = 212 + (event.clientX-rect.left)*1260/rect.width;
      const y = 170 + (event.clientY-rect.top)*546/rect.height;
      const now = performance.now();
      // Sample the swept segment so a fast slash can't skip the ribbon
      // entirely between two pointer events, even on a low refresh display.
      const prev = last && now-last.time < 160 ? last : {x,y};
      const count = Math.max(1,Math.ceil(Math.hypot(x-prev.x,y-prev.y)/10));
      for (let i = 1; i <= count; i++) {
        const at = project(spine,prev.x+(x-prev.x)*i/count,prev.y+(y-prev.y)*i/count);
        hover = null;
        if (!at || Math.abs(at.v) >= 1.36) continue;
        const edge = Math.max(0,(Math.abs(at.v)-.73)/.63);
        const power = 1 - edge*edge*(3-2*edge);
        hover = { s: at.s, v: Math.max(-.82, Math.min(.82,.79*at.v)), power, time: now };
        if (!peak || Math.abs(hover.v) <= Math.abs(peak.v) || now-peak.time > 90) peak = hover;
      }
      last = {x,y,time:now};
      poster.classList.toggle('over-glass', hover?.power > .2);
    }
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerdown',move);
    window.addEventListener('pointerup',e => { if (e.pointerType !== 'mouse') clear() });
    window.addEventListener('pointercancel',clear);
    window.addEventListener('blur',clear);
    window.addEventListener('resize',clear);
    motion.addEventListener('change',clear);
    document.documentElement.addEventListener('pointerleave',clear);
    return (now,dt) => {
      if (dialog.open) clear();
      // Hold a crossing for a few frames, but track a hovering pointer live.
      const target = !hover && peak && now-peak.time < 90 ? peak : hover;
      const power = target?.power ?? 0;
      if (target) {
        const follow = amplitude < .025 || Math.abs(target.s-s) > 200 ? 1 : 1-Math.exp(-dt/23);
        s += (target.s-s)*follow;
        v += (target.v-v)*follow;
      }
      amplitude += (power-amplitude)*(1-Math.exp(-dt/(power>amplitude ? 44 : 135)));
      if (amplitude < .002) amplitude = 0;
      return [s,v,amplitude];
    };
  }

  function start() {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: true });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex], [gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(shader));
        return;
      }
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const spine = buildSpine();
    const { vertices, indices, length } = buildMesh(spine);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i*16);
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    const time = gl.getUniformLocation(program, 'time'), tilt = gl.getUniformLocation(program, 'tilt');
    const cut = gl.getUniformLocation(program, 'cut');
    gl.uniform1f(gl.getUniformLocation(program,'routeLength'),length);
    const advance = trackPointer(spine);
    const star = document.querySelector('.spark').parentElement;
    const starPosition = project(spine,1399,385).s;

    let targetX = 0, targetY = 0, x = 0, y = 0, frame, previous = 0;
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 1920 / canvas.clientWidth);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    });
    resize.observe(canvas);
    window.addEventListener('pointermove', event => {
      targetX = event.clientX * 2 / innerWidth - 1;
      targetY = event.clientY * 2 / innerHeight - 1;
    });
    document.documentElement.addEventListener('pointerleave', () => { targetX = targetY = 0 });
    function render(now) {
      const dt = Math.min(50,now-previous);
      previous = now;
      const [s,v,strength] = advance(now,dt);
      gl.uniform3f(cut,s,v,strength);
      // The texture already contains the star. Let it bend with the glass
      // while its animated SVG highlight is directly under the pointer.
      star.style.opacity = 1 - strength*Math.max(0,1-Math.abs(starPosition-s)/130);
      x += (targetX - x) * .055;
      y += (targetY - y) * .055;
      gl.uniform1f(time, now * .001);
      gl.uniform2f(tilt, x, y);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      canvas.parentElement.classList.add('rendered');
      frame = requestAnimationFrame(render);
    }
    function update() {
      cancelAnimationFrame(frame);
      if (motion.matches || document.hidden || gl.isContextLost()) {
        canvas.parentElement.classList.remove('rendered');
        star.style.removeProperty('opacity');
      } else {
        frame = requestAnimationFrame(render);
      }
    }
    canvas.addEventListener('webglcontextlost', update);
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    update();
  }

  if (map.complete && map.naturalWidth) start();
  else map.addEventListener('load', start, { once: true });
})();
