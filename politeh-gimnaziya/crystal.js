// Малахитовый кристалл: выпуклый многогранник, заданный плоскостями.
// cut от 0 до 1 подводит плоскости к камню, поэтому огранка идёт плавно.
(() => {
const FS = `precision highp float;
uniform vec2 R; uniform mat3 M; uniform float C; uniform float Z; uniform vec4 P[27];
float field(vec3 p){
  p += .10*sin(p.yzx*3.1+vec3(.3,1.7,2.9)) + .035*sin(p.zxy*9.3+vec3(2.,.4,1.1));
  float d = length(p-vec3(.55,.75,.35));
  d = min(d, length(p-vec3(-.62,.15,.45))*1.12);
  d = min(d, length(p-vec3(.25,-.85,.5))*.94);
  d = min(d, length(p-vec3(-.2,.95,-.55))*1.05);
  d = min(d, length(p-vec3(.5,-.15,-.65))*1.08);
  return d + .012*sin(p.x*31.)*sin(p.y*27.);
}
vec3 mal(vec3 p){
  float d = field(p);
  float a = .5+.5*sin(d*46.), b = .5+.5*sin(d*17.+1.3), c = .5+.5*sin(d*103.);
  float v = clamp(.5*a+.42*b+.12*c-.04,0.,1.);
  vec3 k = mix(vec3(.004,.105,.10), vec3(.0,.33,.30), smoothstep(.05,.42,v));
  k = mix(k, vec3(.07,.60,.51), smoothstep(.42,.74,v));
  return mix(k, vec3(.66,.93,.83), smoothstep(.80,1.,v)*.85);
}
vec4 pl(int i){ for(int k=0;k<27;k++) if(k==i) return P[k]; return P[0]; }
void main(){
  vec2 u = (gl_FragCoord.xy*2.-R)/min(R.x,R.y)*Z;
  vec3 ro = M*vec3(0.,0.,4.6), rd = M*normalize(vec3(u,-4.1));
  float tn=-1e5, tf=1e5; vec3 nn=vec3(0.), nf=vec3(0.); int hi=0;
  for(int i=0;i<27;i++){
    float dn=dot(P[i].xyz,rd), t=(P[i].w-dot(P[i].xyz,ro))/dn;
    if(dn<0.){ if(t>tn){tn=t;nn=P[i].xyz;hi=i;} } else if(t<tf){tf=t;nf=P[i].xyz;}
  }
  float px = 2.*Z/min(R.x,R.y)*1.2;
  float cov = smoothstep(0., px*2.2, tf-tn);
  if(tf<=tn){ gl_FragColor=vec4(0.); return; }
  vec3 p=ro+rd*tn; float e=1.;
  for(int i=0;i<27;i++) if(i!=hi) e=min(e, P[i].w-dot(P[i].xyz,p));
  vec3 q=refract(rd,nn,.64); float t2=1e5; vec3 n2=vec3(0.);
  for(int i=0;i<27;i++){ float dn=dot(P[i].xyz,q); if(dn>0.){ float t=(P[i].w-dot(P[i].xyz,p))/dn; if(t<t2){t2=t;n2=P[i].xyz;} } }
  vec3 b=p+q*t2, r2=reflect(q,-n2);
  vec3 L1=M*normalize(vec3(-.55,.85,.6)), L2=M*normalize(vec3(.9,-.1,.45));
  float l=.16+1.02*pow(max(dot(nn,L1),0.),1.4)+.26*max(dot(nn,L2),0.);
  vec3 col = mal(p)*l;
  float in1=pow(max(dot(r2,L1),0.),3.);
  col += mal(b)*(.10+1.1*in1)*.6;
  vec3 r=reflect(rd,nn);
  float fr=.05+.75*pow(1.-max(dot(-rd,nn),0.),4.);
  col += vec3(.80,1.,.95)*fr*.55;
  col += vec3(1.,.98,.92)*(pow(max(dot(r,L1),0.),26.)*.75+pow(max(dot(r,L2),0.),60.)*.5);
  col += vec3(.75,1.,.92)*(1.-smoothstep(.001,.009,e))*.34;
  col = pow(col, vec3(.92));
  gl_FragColor=vec4(col*cov,cov);
}`;
const N = [];                       // [x,y,z, расстояние, когда начинает резаться]
const ring = (n, tilt, d, off, from, to) => { for (let i = 0; i < n; i++) {
  const a = (i / n + off) * Math.PI * 2, t = tilt * Math.PI / 180;
  N.push([Math.cos(a) * Math.cos(t), Math.sin(t), Math.sin(a) * Math.cos(t), d, from + (to - from) * i / n]); } };
ring(6, 0, .70, .02, -1, -1);        // грубый скол: есть всегда
N.push([.2, .96, .16, 1.2, -1], [-.16, -.96, .2, 1.2, -1]);
ring(6, 31, .86, .06, .02, .34);     // верхняя пирамида
ring(6, -33, .88, .1, .3, .6);      // нижняя
ring(6, 7, .665, .105, .55, .8);     // малые боковые грани
N.push([.0, 1, .0, 1.27, .88]);      // площадка
N.forEach(n => { const l = Math.hypot(n[0], n[1], n[2]); n[0] /= l; n[1] /= l; n[2] /= l; });
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

window.Crystal = function (cv, o = {}) {
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { cv.classList.add('nogl'); return { set cut(v) {}, get cut() { return 1; } }; }
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), uR = U('R'), uM = U('M'), uZ = U('Z'), uP = U('P');
  const s = { cut: o.cut ?? 1, want: o.cut ?? 1, yaw: o.yaw ?? .5, pitch: o.pitch ?? .22, vy: 0, on: true, drag: null };
  const planes = new Float32Array(27 * 4);
  let last = 0, raf = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };
  const draw = () => {
    size(); gl.viewport(0, 0, cv.width, cv.height);
    N.forEach((n, i) => { const k = n[4] < 0 ? 1 : ease((s.cut - n[4]) / .12);
      planes.set([n[0], n[1], n[2], n[3] + (1 - k) * .75], i * 4); });
    const a = s.yaw, b = s.pitch, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    gl.uniformMatrix3fv(uM, false, [ca, 0, -sa, sa * sb, cb, ca * sb, sa * cb, -sb, ca * cb]);
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uZ, o.zoom ?? 1.28); gl.uniform4fv(uP, planes);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const step = t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    s.cut += (s.want - s.cut) * Math.min(1, dt * (o.speed ?? 4));
    if (!s.drag) { s.yaw += (.16 + s.vy) * dt; s.vy *= .95; }
    draw(); raf = s.on ? requestAnimationFrame(step) : 0;
  };
  const go = () => { if (calm) return draw(); if (!raf && s.on) { last = performance.now(); raf = requestAnimationFrame(step); } };
  new IntersectionObserver(e => { s.on = e[0].isIntersecting; go(); }).observe(cv);
  new ResizeObserver(() => calm && draw()).observe(cv);
  cv.addEventListener('pointerdown', e => { s.drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!s.drag) return; const dx = e.clientX - s.drag[0];
    s.yaw -= dx * .009; s.vy = -dx * .45;
    if (e.pointerType === 'mouse') s.pitch = Math.max(-.7, Math.min(.7, s.pitch + (e.clientY - s.drag[1]) * .006));
    s.drag = [e.clientX, e.clientY]; if (calm) draw(); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => s.drag = null);
  return { get cut() { return s.want; }, set cut(v) { s.want = v; if (calm) { s.cut = v; draw(); } }, jump(v) { s.cut = s.want = v; draw(); } };
};
})();
