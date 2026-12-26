(() => {
  const map = document.getElementById('glass-map');
  const canvas = document.getElementById('ribbon');
  const touch = matchMedia('(pointer: coarse)');
  let visible = false;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // Paired outer and inner edges of the visible ribbon, followed by depth.
  // Its return behind the wordmark is occluded. The map holds just the strip,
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

  async function buildMesh(spine) {
    // Rail attributes interpolate linearly across each section. Only the
    // tight curves need intermediate vertices to keep the triangles aligned.
    const columns = 8;
    const vertices = new Float32Array(spine.length * (columns + 1) * 12);
    const indices = new Uint16Array((spine.length - 1) * columns * 6);
    let index = 0;
    let frameStart = performance.now();
    const route = document.getElementById('route');
    const length = route.getTotalLength();
    const samples = [];
    for (let l = 0; l <= length; l += 4) {
      if (l % 32 === 0 && performance.now() - frameStart > 8) {
        await nextFrame();
        frameStart = performance.now();
      }
      const p = route.getPointAtLength(l);
      const sample = project(spine,p.x,p.y);
      if (sample && (!samples.length || sample.s > samples.at(-1).s)) {
        samples.push({...sample,l});
      }
    }

    let k = 1;
    for (const [i,row] of spine.entries()) {
      if (i % 64 === 0 && performance.now() - frameStart > 7) {
        await nextFrame();
        frameStart = performance.now();
      }
      const {cx,cy,depth,s,rx,ry,nx,ny} = row;
      while (k < samples.length-1 && samples[k].s < s) k++;
      const a = samples[k-1], b = samples[k];
      const t = Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s)));
      const line = a.v + (b.v-a.v)*t;
      const travel = a.l + (b.l-a.l)*t + Math.min(0,s-a.s) + Math.max(0,s-b.s);
      const margin = 1+9/Math.hypot(rx,ry);
      for (let j = 0; j <= columns; j++) {
        const n = i*(columns+1)+j;
        const v = (2*j/columns-1)*margin;
        vertices.set([cx,cy,depth,s,rx,ry,nx,ny,v,travel,line,0],n*12);
        if (i && j) {
          indices.set([n-columns-2,n-columns-1,n,n,n-1,n-columns-2], index);
          index += 6;
        }
      }
    }
    return {vertices,indices,length};
  }

  // Cache the coordinates of the original strip once. Looking them up
  // backwards along the flow lets the water divide and reconnect anywhere,
  // including across the tight bends, without stretching mesh triangles.
  const mapVertex = `#version 300 es
    layout(location=0) in vec4 spine;
    layout(location=1) in vec4 rail;
    layout(location=2) in vec4 strip;
    out vec4 surface;
    out vec3 path;
    void main() {
      vec2 p = spine.xy + rail.xy*strip.x;
      gl_Position = vec4(2.*(p-vec2(212.,170.))/vec2(1260.,546.)-1.,0.,1.);
      surface = vec4(.5+.5*rail.zw, .5+strip.x*.25, max(10.,dot(rail.xy,rail.zw))/80.);
      path = vec3(spine.w,strip.y,strip.z);
    }`;

  const mapFragment = `#version 300 es
    precision highp float;
    in vec4 surface;
    in vec3 path;
    layout(location=0) out vec4 geometry;
    layout(location=1) out vec4 route;
    // Store arc length across two channels. Dotted path length differs
    // from it by a slowly varying offset measured along the front rail.
    uniform vec2 range;
    void main() {
      float s = path.x/16.;
      geometry = surface;
      route = vec4(floor(s)/255.,fract(s),(path.y-path.x-range.x)/range.y,.5+.25*path.z);
    }`;

  const vertex = `#version 300 es
    out vec2 position;
    void main() {
      vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2.-1.;
      position = vec2(842.,443.) + p*vec2(722.,365.);
      gl_Position = vec4(p.x,-p.y,0.,1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    uniform highp sampler2D glass, geometry, route;
    uniform float time, routeLength;
    uniform vec2 tilt, range;
    uniform vec3 trail[10];
    uniform int count;
    uniform vec4 bounds;
    in vec2 position;
    out vec4 color;

    // The cursor sweeps out a tapered channel. A smooth union keeps turns
    // round, even when pointer events arrive far apart.
    vec4 channel(vec2 p) {
      vec3 a = trail[0];
      vec2 delta = p-a.xy;
      float d = length(delta)-a.z, radius = a.z;
      vec2 normal = delta/max(length(delta),.01);
      for (int i=1; i<10; ++i) {
        if (i>=count) break;
        vec3 b = trail[i];
        vec3 step = b-a;
        float span = length(step.xy);
        if (span <= -step.z+.01) {
          a = b;
          delta = p-a.xy;
          continue;
        }
        vec2 axis = step.xy/span;
        float along = dot(delta,axis);
        float slope = clamp(step.z/span,-.99,.99);
        float crossDist = length(delta-along*axis);
        float x = clamp(along+crossDist*slope*inversesqrt(1.-slope*slope),0.,span);
        vec2 q = delta-axis*x;
        float r = mix(a.z,b.z,x/span);
        float gap = length(q)-r;
        vec2 n = q/max(length(q),.01);
        float k = min(14.,r*.38)+.01;
        float blend = clamp(.5+.5*(d-gap)/k,0.,1.);
        d = mix(d,gap,blend)-k*blend*(1.-blend);
        normal = mix(normal,n,blend);
        radius = mix(radius,r,blend);
        a = b;
        delta = p-a.xy;
      }
      return vec4(normal,d,radius);
    }

    // Studio environment reflected in polished silver. Two long dark flags
    // border the softbox, with warm paper and red artwork reflected below.
    vec3 studio(vec3 r, float flow) {
      float h = dot(r,vec3(.23,-.85,.46)) + .058*flow;
      vec3 metal = mix(vec3(.26,.31,.37),vec3(1.,.99,.975),smoothstep(-1.,.38,h));
      metal = mix(metal,vec3(.022,.039,.061),smoothstep(.49,.55,h)*(1.-smoothstep(.72,.84,h)));
      metal = mix(metal,vec3(.94,.97,1.),smoothstep(.8,.96,h));
      metal = mix(metal,vec3(.085,.103,.125),smoothstep(-.56,-.51,h)*(1.-smoothstep(-.46,-.32,h)));
      metal = mix(metal,vec3(.97,.95,.93),1.-smoothstep(-.96,-.73,h));
      float bounce = smoothstep(.4,.9,-r.x)*(1.-smoothstep(.018,.065,abs(h+.64)));
      metal = mix(metal,vec3(.69,.025,.012),bounce*.88);
      metal += vec3(.74,.85,1.)*(1.-smoothstep(.012,.068,abs(h-.44)))*.53;
      float stripe = h+.17+.14*r.x;
      float softness = max(.072,fwidth(stripe));
      metal *= 1.-.39*(.072/softness)*(1.-smoothstep(.0,softness,abs(stripe)));
      metal += vec3(.89,.94,1.)*.44*(1.-smoothstep(.01,.10,abs(stripe+.09)));
      metal += vec3(.85,.95,1.)*pow(max(0.,dot(r,normalize(vec3(.34,.44,.83)))),42.)*.92;
      return metal;
    }

    void main(){
      vec4 wave = vec4(0.,0.,500.,0.);
      if (count>0 && all(lessThan(abs(position-bounds.xy),bounds.zw))) {
        wave = channel(position);
      }
      float gap = wave.z, radius = wave.w;
      if (gap < -3.) discard;
      // Inverse circular streamline map. Displaced volume gathers at
      // the two shoulders, then flows back in behind the moving pointer.
      float influence = radius / (radius+max(0.,gap)+.001);
      float force = influence*(1.-smoothstep(18.,105.,gap));
      vec2 source = position - wave.xy*(.95*radius*force);
      vec2 uv = (source-vec2(212.,170.))/vec2(1260.,546.);
      vec4 base = texture(glass,uv);
      if (base.a < .002 || any(greaterThan(abs(uv-.5),vec2(.5)))) discard;
      vec4 rail = texture(geometry,uv);
      vec4 path = texture(route,uv);
      float s = dot(path.xy,vec2(4080.,16.));
      float v = (rail.z-.5)*4.;
      float width = 80.*rail.w;
      vec2 n = normalize(2.*rail.xy-1.);
      vec2 t = vec2(-n.y,n.x);
      vec3 eye = normalize(vec3(tilt*.13,1.));

      // Blend the free surface and the inner wall of the wake as one
      // rounded cross section. Its gradient turns the reflections along
      // both branches and closes the stream without a seam.
      float rim = (1.-v*v)*width*.5;
      float fillet = min(width*.36,radius*.62)+.01;
      float wall = clamp(.5+.5*(rim-gap)/fillet,0.,1.);
      float height = mix(rim,gap,wall)-fillet*wall*(1.-wall);
      float edge = clamp(fwidth(height)*.55,.55,2.);
      float water = smoothstep(-edge,edge,height);
      float activeFlow = smoothstep(0.,9.,radius);
      float alpha = base.a*mix(1.,water,smoothstep(.0,.14,wall));
      if (alpha < .002) discard;

      float u = s-time*236.;
      float stream = sin(.010*u+1.7*v)+.36*sin(.023*u-3.4*v);
      float glint = .5+.5*cos(.013*u+v*3.6+.7*stream);
      float roll = .066*stream + .019*sin(.031*u+4.7*v);
      float transverse = sin(asin(clamp(v,-.999,.999)) + roll);
      float axial = .033*cos(.021*u-1.5*v);
      float current = dot(position-trail[0].xy,t);
      float bend = dot(n,wave.xy);
      // Jacobian of radial displacement rotates the outer edge normal.
      vec2 outer = n*(1.-.95*force*influence)+1.9*force*influence*bend*wave.xy;
      vec2 slope = mix(outer*transverse, -wave.xy,wall);
      float z = sqrt(max(.0001,2.*height/max(width,1.)));
      z = mix(sqrt(max(.0001,1.-transverse*transverse)),z,wall);
      float ripple = sin(.049*current-6.*time+.07*gap+.8*stream);
      slope += t*(axial*z+.09*force*ripple);
      vec3 normal = normalize(vec3(slope,z));
      vec3 chrome = studio(reflect(-eye,normal),stream+force*ripple);
      // Thin sheets reflect a broader light source than the main band.
      float thin = force*smoothstep(.25,.9,abs(bend));
      chrome = mix(chrome,vec3(.61,.69,.77),.36*thin);
      chrome += vec3(.15,.18,.22)*thin*smoothstep(.4,1.,ripple);

      float red = smoothstep(.13,.47,base.r-base.g);
      float silver = mix(.63,.17,smoothstep(.69,1.,abs(v)))*(1.-red*.82);
      float wet = max(wall,force)*activeFlow;
      // Print the red artwork at full saturation, as on the master poster:
      // the source texture carries a desaturated brick red, so red-masked
      // pixels get a luminance-preserving saturation boost before the
      // chrome reflections blend in.
      vec3 art = clamp((base.rgb-.5)*1.16+.5,0.,1.);
      float ink = dot(art,vec3(.299,.587,.114));
      art = clamp(mix(vec3(ink),art,1.+.45*red),0.,1.);
      vec3 lit = mix(art,chrome,mix(silver,1.,wet));
      lit += vec3(.8,.92,1.)*.19*pow(glint,34.)*(1.-red);
      lit *= 1.-.57*wall*(1.-smoothstep(.0,.17,z));

      // The printed route stays on the original streamline. Fade it inside
      // the turbulent area so it never leaves isolated dots in the gap.
      vec2 signal = vec2(s+range.x+path.z*range.y,(v-(path.w-.5)*4.)*width);
      float acrossLine = abs(signal.y);
      float phaseDot = mod(signal.x - time*49. + 4.475,8.95)-4.475;
      float d = length(vec2(acrossLine,phaseDot));
      float aa = clamp(fwidth(d)*.5,.38,1.55);
      float dotRadius = 2.1 + .68*smoothstep(.8,1.55,aa);
      float dotAlpha = 1.-smoothstep(dotRadius-aa,dotRadius+aa,d);
      float thread = .57*(1.-smoothstep(.1,.92,acrossLine));
      float mask = smoothstep(0.,156.,signal.x)*(1.-smoothstep(routeLength-5.,routeLength,signal.x));
      lit = mix(lit,vec3(.79,.02,.019),max(dotAlpha,thread)*mask*.95*(1.-smoothstep(.12,.8,wet)));
      color = vec4(lit,alpha);
    }`;

  // Simplify the swept path in (x,y,radius). Keeping the radius as a third
  // coordinate preserves pauses at either end of a fast, straight swipe.
  function simplify(points) {
    while (points.length>10) {
      let least=Infinity, index=1;
      for (let i=1; i<points.length-1; i++) {
        const a=points[i-1], b=points[i], c=points[i+1];
        const dx=c.x-a.x, dy=c.y-a.y, dr=c.r-a.r;
        const x=b.x-a.x, y=b.y-a.y, r=b.r-a.r;
        const t=Math.max(0,Math.min(1,(x*dx+y*dy+r*dr)/(dx*dx+dy*dy+dr*dr+.001)));
        const error=(x-t*dx)**2+(y-t*dy)**2+(r-t*dr)**2;
        if (error<least) { least=error; index=i }
      }
      points.splice(index,1);
    }
  }

  function trackPointer(spine) {
    const poster = canvas.closest('.poster');
    const history = [];
    const trail = new Float32Array(30);
    const lifetime = 520;
    let pointer, entered = 0;
    function clear() {
      if (pointer) history.push({...pointer,time:performance.now()});
      pointer = null;
      poster.classList.remove('over-glass');
    }
    function move(event) {
      if (!visible || motion.matches || event.target.closest?.('button')) {
        clear();
        return;
      }
      const rect = map.getBoundingClientRect();
      const x = 212+(event.clientX-rect.left)*1260/rect.width;
      const y = 170+(event.clientY-rect.top)*546/rect.height;
      if (x < 95 || x > 1594 || y < 48 || y > 838) {
        clear();
        return;
      }
      const time = performance.now();
      if (!pointer) {
        history.length = 0;
        entered = time;
      } else if (time-pointer.time > 65) {
        history.push({...pointer,time:time-25});
      } else if (history.length>1 && time-history.at(-2).time<15) {
        history.pop();
      }
      pointer = {x,y,time};
      history.push(pointer);
      poster.classList.toggle('over-glass', !!project(spine,x,y));
    }
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerdown',move);
    window.addEventListener('pointerup',e => { if (e.pointerType !== 'mouse') clear() });
    window.addEventListener('pointercancel',clear);
    window.addEventListener('blur',clear);
    window.addEventListener('resize',clear);
    motion.addEventListener('change',clear);
    document.documentElement.addEventListener('pointerleave',clear);

    return now => {
      while (history.length>1 && history[0].time < now-lifetime) history.shift();
      const last = history.at(-1);
      if (!last || (!pointer && now-last.time >= lifetime)) return null;
      const size = 69*(1-Math.exp(-Math.max(0,now-entered)/42));
      const points = [];
      if (pointer) points.push({...pointer,r:size});
      for (let i=history.length-1; i>=0; i--) {
        const {x,y,time}=history[i];
        const age = Math.max(0,Math.min(1,(now-time)/lifetime));
        const r = size*(1-age)**1.5;
        const prev = points.at(-1);
        if (prev && Math.hypot(prev.x-x,prev.y-y,prev.r-r)<5) continue;
        points.push({x,y,r});
      }
      simplify(points);
      let count=0;
      let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity, star=1;
      for (const {x,y,r} of points) {
        const i = count*3;
        trail[i]=x; trail[i+1]=y; trail[i+2]=r;
        count++;
        left=Math.min(left,x-r); right=Math.max(right,x+r);
        top=Math.min(top,y-r); bottom=Math.max(bottom,y+r);
        star=Math.min(star,Math.max(0,(Math.hypot(x-1399,y-385)-r-38)/65));
      }
      if (right<95 || bottom<48 || left>1594 || top>838 || size<.1) return null;
      return {trail,count,star,bounds:[(left+right)/2,(top+bottom)/2,
        (right-left)/2+125,(bottom-top)/2+125]};
    };
  }

  async function compile(gl,parallel,vs,fs) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vs], [gl.FRAGMENT_SHADER,fs]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    // Avoid forcing a synchronous compiler round-trip for each shader.
    while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)) {
      await nextFrame();
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn(gl.getProgramInfoLog(program));
      return;
    }
    return program;
  }

  // Retain the static glass while preparing the animated surface.
  // Split CPU mesh work and GPU setup across frames on slower devices.
  const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
  async function start() {
    if(document.hidden || !visible || motion.matches) return;
    startup.disconnect();
    motion.removeEventListener('change',schedule);
    document.removeEventListener('visibilitychange',schedule);
    const spine = buildSpine();
    await nextFrame();
    const {vertices,indices,length} = await buildMesh(spine);
    await nextFrame();
    const gl = canvas.getContext('webgl2', {alpha:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false,powerPreference:touch.matches?"low-power":"default"});
    if (!gl) return;
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const [atlas,program] = await Promise.all([
      compile(gl,parallel,mapVertex,mapFragment),
      compile(gl,parallel,vertex,fragment)
    ]);
    if (!atlas || !program) return;
    gl.useProgram(atlas);
    let low = Infinity, high = -Infinity;
    for (let i=0; i<vertices.length; i+=12) {
      const offset = vertices[i+9]-vertices[i+3];
      low = Math.min(low,offset);
      high = Math.max(high,offset);
    }
    gl.uniform2f(gl.getUniformLocation(atlas,'range'),low,high-low);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i*16);
    }
    // Cache the geometry at design resolution, independent of viewport
    // changes. The original image supplies its anti-aliased silhouette.
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    const attachments = [gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1];
    const format = gl.getExtension('EXT_color_buffer_float') ? gl.RGBA16F : gl.RGBA8;
    for (const [i,attachment] of attachments.entries()) {
      gl.activeTexture(gl.TEXTURE1+i);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texStorage2D(gl.TEXTURE_2D,1,format,1260,546);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,texture,0);
    }
    gl.drawBuffers(attachments);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) return;
    gl.viewport(0,0,1260,546);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.deleteFramebuffer(buffer);
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(program);
    gl.deleteProgram(atlas);
    gl.uniform1i(gl.getUniformLocation(program,'geometry'),1);
    gl.uniform1i(gl.getUniformLocation(program,'route'),2);
    gl.uniform2f(gl.getUniformLocation(program,'range'),low,high-low);
    gl.uniform1f(gl.getUniformLocation(program,'routeLength'),length);
    const trail = gl.getUniformLocation(program,'trail[0]');
    const count = gl.getUniformLocation(program,'count');
    const bounds = gl.getUniformLocation(program,'bounds');
    const advance = trackPointer(spine);
    const star = document.querySelector('.spark').parentElement;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    const time = gl.getUniformLocation(program, 'time'), tilt = gl.getUniformLocation(program, 'tilt');
    let targetX = 0, targetY = 0, x = 0, y = 0, frame, previous = 0;
    const resize = new ResizeObserver(() => {
      const ratio = touch.matches
        ? Math.min(devicePixelRatio, 2, 1280 / canvas.clientWidth)
        : Math.min(devicePixelRatio, 1920 / canvas.clientWidth);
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
      frame = requestAnimationFrame(render);
      // Keep touch interaction responsive, but avoid redrawing the idle
      // reflections at a phone's full 90/120 Hz refresh rate.
      if(touch.matches && !active && now-previous < 31) return;
      const dt = Math.min(50,now-previous);
      previous = now;
      const wake = advance(now);
      active = !!wake;
      gl.uniform1i(count,wake?.count || 0);
      if (wake) {
        gl.uniform3fv(trail,wake.trail);
        gl.uniform4fv(bounds,wake.bounds);
      }
      star.style.opacity = wake?.star ?? 1;
      const follow = 1-Math.exp(-dt/96);
      x += (targetX - x)*follow;
      y += (targetY - y)*follow;
      gl.uniform1f(time,now*.001);
      gl.uniform2f(tilt,x,y);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      if (!rendered) {
        canvas.parentElement.classList.add('rendered');
        rendered = true;
      }
    }
    let active = false, rendered = false;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(canvas);
    function update() {
      cancelAnimationFrame(frame);
      if (motion.matches || document.hidden || !visible || gl.isContextLost()) {
        rendered = false;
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

  // The image, animated signal and star work immediately, including on
  // reduced-motion devices. Start the GPU only for a visible hero after paint.
  let scheduled = false;
  function schedule() {
    if(scheduled || !visible || document.hidden || motion.matches || !map.naturalWidth || !map.complete) return;
    scheduled = true;
    requestAnimationFrame(()=>{
      const initialize = () => { scheduled = false; start(); };
      if(window.requestIdleCallback) requestIdleCallback(initialize,{timeout:500});
      else setTimeout(initialize,0);
    });
  }
  const startup = new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    schedule();
  });
  // A local file URL needs an embedded, origin-clean texture for WebGL.
  if(location.protocol==='file:') {
    map.parentElement.querySelector('source').remove();
    const embedded = document.createElement('script');
    embedded.src='assets/glass.js';
    embedded.onload=()=>startup.observe(canvas);
    document.head.append(embedded);
  } else {
    startup.observe(canvas);
  }
  map.addEventListener('load',schedule,{once:true});
  motion.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);
})();
