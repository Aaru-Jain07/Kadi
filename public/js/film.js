// Path-traced stills with a steady camera. The picture only slides and zooms as one piece, so straight edges stay straight.
const VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform float mixv,asp,fade,shift,lensT,fxa,fxb;uniform vec3 ca,cb,paper;uniform vec2 ptr,lens;
vec2 fit(vec2 u,float fx){float a=asp/(16./9.);if(a>1.)u.y=(u.y-.5)/a+.5;else u.x=(u.x-.5)*a+clamp(fx,a*.5,1.-a*.5);return u;}
vec3 shot(sampler2D C,vec2 u,vec3 c){return texture2D(C,clamp((u-.5)/(1.065+c.z)+.5+c.xy*.5,.001,.999)).rgb;}
vec3 ramp(float x){x=clamp(x,0.,1.);vec3 a=vec3(.05,.25,.48),b=vec3(.16,.62,.72),c=vec3(.96,.80,.32),d=vec3(.86,.22,.10);return x<.33?mix(a,b,x/.33):x<.66?mix(b,c,(x-.33)/.33):mix(c,d,(x-.66)/.34);}
void main(){vec2 u=v;u.x-=shift;vec3 c=shot(A,fit(u,fxa),ca+vec3(ptr,0.));if(mixv>.001)c=mix(c,shot(B,fit(u,fxb),cb+vec3(ptr,0.)),mixv);
if(lensT>-90.){vec2 q0=(v-lens)*vec2(asp,1.);float r=length(q0);if(r<.16){float l=dot(c,vec3(.3,.6,.1));float red=clamp((c.r-max(c.g,c.b))*2.2,0.,1.);vec3 th=ramp((lensT-4.)/34.+(l-.45)*.30-red*.05);c=mix(c,th*(.72+.5*l),1.-smoothstep(.146,.150,r));c=mix(c,vec3(1.),1.-smoothstep(0.,.004,abs(r-.148)));}}
if(fade>0.)c=mix(c,paper,(1.-smoothstep(.30,.62,v.x))*fade);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
// dust in the light: points drift on slow noise, blur with distance, and pass behind nearer things
const PV = `attribute vec4 s;uniform float t,H,amt,fade;uniform vec2 ptr;varying float a,z;void main(){z=s.z;vec2 p=s.xy+vec2(t*(.006+.010*s.w),-t*(.003+.006*s.w))*(.5+z);p=fract(p);p+=ptr*(z-.45)*-1.6;gl_Position=vec4(p*2.-1.,0.,1.);float tw=.45+.55*sin(t*(.6+s.w)+s.w*90.);a=tw*amt*(.25+.75*z)*mix(1.,smoothstep(.46,.66,p.x),fade);gl_PointSize=H*(.0022+.0095*z*z*(.4+s.w));}`;
const PF = `precision mediump float;varying float a,z;uniform vec3 tint;void main(){float r=length(gl_PointCoord-.5)*2.;float k=(1.-smoothstep(mix(.0,.5,z),1.,r))*a;gl_FragColor=vec4(tint*k,0.);}`;
// a few specks of dust in the sunlight, farm and mandi only: amount and colour
export const FX = { farm: [.16, 1, .86, .55], mandi: [.18, 1, .84, .60] };
const OFF = [0, 1, 1, 1];
export class Film {
  constructor(canvas, shots, base = 'img/') {
    this.c = canvas; this.shots = shots; this.base = base; this.tex = {}; this.ok = false; this.live = true; this.scale = 1; this.s = { a: 0, b: 0, mix: 0, ca: [0, 0, 0], cb: [0, 0, 0], fade: 0, shift: 0, lensT: -99 }; this.ptr = [0, 0]; this.pt = [0, 0]; this.lens = [.5, .5];
    const g = this.g = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!g) return;
    const prog = (v, f, at) => { const p = g.createProgram(); for (const [ty, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(ty); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); g.attachShader(p, o); } g.bindAttribLocation(p, 0, at); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k] = g.getUniformLocation(p, k); } return { p, u }; };
    try { this.q = prog(VS, FS, 'p'); this.d = prog(PV, PF, 's'); } catch (e) { console.warn('film off', e); return; }
    const buf = a => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.STATIC_DRAW); return b; }; this.quad = buf([-1, -1, 3, -1, -1, 3]); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, P = []; for (let i = 0; i < 260; i++) P.push(r(), r(), Math.pow(r(), 1.6), r()); this.pts = buf(P); g.enableVertexAttribArray(0);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1); this.ok = true; this.size();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; canvas.parentElement.classList.add('nofilm'); });
  }
  make() { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; }
  load(i) { const n = this.shots[i].id; return this.tex[n] ||= new Promise((ok, no) => { const im = new Image; im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => ok(im)); im.onerror = no; im.src = this.base + n + '.webp'; }).then(a => this.ok ? this.tex[n] = { a: this.up(a) } : null); }
  up(im) { const g = this.g, t = this.make(); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); return t; }
  ready(i) { const x = this.tex[this.shots[i].id]; return x && x.a ? x : null; }
  size() { const d = Math.min(devicePixelRatio || 1, 1.5) * this.scale, w = Math.round(this.c.clientWidth * d), h = Math.round(this.c.clientHeight * d); if (w && (this.c.width !== w || this.c.height !== h)) { this.c.width = w; this.c.height = h; return true; } }
  draw(time = 0) {
    if (!this.ok) return; const g = this.g, s = this.s, u = this.q.u; let A = this.ready(s.a), B = this.ready(s.b), mix = s.mix; if (!A && !B) return; if (!A) A = B; if (!B) { B = A; mix = 0; } const T = this.live ? time % 1000 : 0, fa = this.live ? FX[this.shots[s.a].id] || OFF : OFF, fb = this.live ? FX[this.shots[s.b].id] || OFF : OFF;
    g.viewport(0, 0, this.c.width, this.c.height); g.disable(g.BLEND); g.useProgram(this.q.p); [A.a, B.a].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }); g.uniform1i(u.A, 0); g.uniform1i(u.B, 1);
    const f = { mixv: mix, asp: this.c.width / this.c.height, fade: s.fade, shift: s.shift, lensT: s.lensT, fxa: this.shots[s.a].fx ?? .5, fxb: this.shots[s.b].fx ?? .5 }; for (const k in f) g.uniform1f(u[k], f[k]); g.uniform3fv(u.ca, s.ca); g.uniform3fv(u.cb, s.cb); g.uniform2fv(u.ptr, this.ptr); g.uniform2fv(u.lens, this.lens); g.uniform3f(u.paper, .957, .973, .969);
    g.bindBuffer(g.ARRAY_BUFFER, this.quad); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3);
    const m = fa.map((x, i) => x + (fb[i] - x) * mix); if (m[0] > .01) { const d = this.d.u; g.useProgram(this.d.p); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.uniform1f(d.t, T); g.uniform1f(d.H, this.c.height); g.uniform1f(d.amt, m[0]); g.uniform1f(d.fade, s.fade); g.uniform2fv(d.ptr, this.ptr); g.uniform3f(d.tint, m[1], m[2], m[3]); g.bindBuffer(g.ARRAY_BUFFER, this.pts); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0); g.drawArrays(g.POINTS, 0, 260); }
  }
}
