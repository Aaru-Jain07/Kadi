// Path-traced stills with their depth maps. The shader moves a real camera a little through each one.
const VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,Ad,B,Bd;uniform float mixv,asp,heat,t,fade,shift;uniform vec3 ca,cb;uniform vec2 ptr,lens;uniform vec3 paper;uniform float lensT;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}
vec2 fit(vec2 u,float fx){float a=asp/(16./9.);if(a>1.)u.y=(u.y-.5)/a+.5;else u.x=(u.x-.5)*a+clamp(fx,a*.5,1.-a*.5);return u;}
vec2 warp(sampler2D D,vec2 u,vec3 c){vec2 q=u;for(int i=0;i<7;i++){float d=texture2D(D,vec2(q.x,q.y)).r;float z=1.+c.z*(.45+.55*d);q=(u-.5)/z+.5+(d-.45)*c.xy*.62;}return clamp(q,.002,.998);}
vec3 ramp(float x){x=clamp(x,0.,1.);vec3 a=vec3(.05,.25,.48),b=vec3(.16,.62,.72),c=vec3(.96,.80,.32),d=vec3(.86,.22,.10);return x<.33?mix(a,b,x/.33):x<.66?mix(b,c,(x-.33)/.33):mix(c,d,(x-.66)/.34);}
uniform float fxa,fxb;
void main(){vec2 u=v;u.x-=shift;vec2 w=vec2(0.);w.x+=(n(vec2(u.x*26.,u.y*40.-t*1.7))-.5)*.0045*heat*(1.-smoothstep(.15,.75,u.y));
vec2 ua=warp(Ad,fit(u+w,fxa),ca+vec3(ptr,0.)),ub=warp(Bd,fit(u+w,fxb),cb+vec3(ptr,0.));vec3 a=texture2D(A,ua).rgb,b=texture2D(B,ub).rgb;
float da=texture2D(Ad,ua).r;float f=fb(v*vec2(asp,1.)*3.2)*.55+v.x*.45;float e=mixv*1.25-.12;float m=(1.-smoothstep(e-.05,e+.05,f));vec3 c=mix(a,b,m);float edge=(1.-smoothstep(0.,.055,abs(f-e)))*step(.001,mixv)*step(mixv,.999);c=mix(c,vec3(.94,.98,1.),edge*.75);
vec2 q=(v-lens)*vec2(asp,1.);float r=length(q);if(lensT>-90.){float l=dot(c,vec3(.3,.6,.1));float red=clamp((c.r-max(c.g,c.b))*2.2,0.,1.);float T=(lensT-4.)/34.;vec3 th=ramp(T+(l-.45)*.30-red*.05);float k=(1.-smoothstep(.146,.150,r));c=mix(c,th*(.72+.5*l),k);c=mix(c,vec3(1.),(1.-smoothstep(.0,.004,abs(r-.148))));}
float pf=smoothstep(.30,.62,v.x+ (fb(v*3.)-.5)*.05);c=mix(c,paper,(1.-pf)*fade);
gl_FragColor=vec4(c,1.);}`;
export class Film {
  constructor(canvas, shots, base = 'img/') {
    this.c = canvas; this.shots = shots; this.base = base; this.tex = {}; this.ok = false; this.s = { a: 0, b: 0, mix: 0, ca: [0, 0, 0], cb: [0, 0, 0], heat: 0, fade: 0, shift: 0, lensT: -99 }; this.ptr = [0, 0]; this.pt = [0, 0]; this.lens = [.5, .5];
    const g = this.g = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!g) return;
    const sh = (ty, s) => { const o = g.createShader(ty); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
    try { const p = this.p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); g.useProgram(p); } catch (e) { console.warn('film off', e); return; }
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(this.p, 0, 'p'); const loc = g.getAttribLocation(this.p, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    this.u = {}; for (const k of ['A', 'Ad', 'B', 'Bd', 'mixv', 'asp', 'heat', 't', 'fade', 'shift', 'ca', 'cb', 'ptr', 'lens', 'paper', 'lensT', 'fxa', 'fxb']) this.u[k] = g.getUniformLocation(this.p, k);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); this.ok = true; this.size();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; canvas.parentElement.classList.add('nofilm'); });
  }
  load(i) { const n = this.shots[i].id; return this.tex[n] ||= Promise.all([n + '.webp', n + '_d.webp'].map(f => new Promise((ok, no) => { const im = new Image; im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => ok(im)); im.onerror = no; im.src = this.base + f; }))).then(([a, d]) => this.ok ? this.tex[n] = { a: this.up(a), d: this.up(d) } : null); }
  up(im) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; }
  ready(i) { const x = this.tex[this.shots[i].id]; return x && x.a ? x : null; }
  size() { const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(this.c.clientWidth * d), h = Math.round(this.c.clientHeight * d); if (w && (this.c.width !== w || this.c.height !== h)) { this.c.width = w; this.c.height = h; this.g?.viewport(0, 0, w, h); return true; } }
  draw(time = 0) {
    if (!this.ok) return; const g = this.g, u = this.u, s = this.s; let A = this.ready(s.a), B = this.ready(s.b), mix = s.mix; if (!A && !B) return; if (!A) { A = B; } if (!B) { B = A; mix = 0; }
    [A.a, A.d, B.a, B.d].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }); g.uniform1i(u.A, 0); g.uniform1i(u.Ad, 1); g.uniform1i(u.B, 2); g.uniform1i(u.Bd, 3);
    g.uniform1f(u.mixv, mix); g.uniform1f(u.asp, this.c.width / this.c.height); g.uniform1f(u.heat, s.heat); g.uniform1f(u.t, time); g.uniform1f(u.fade, s.fade); g.uniform1f(u.shift, s.shift); g.uniform3fv(u.ca, s.ca); g.uniform3fv(u.cb, s.cb); g.uniform2fv(u.ptr, this.ptr); g.uniform2fv(u.lens, this.lens); g.uniform1f(u.lensT, s.lensT); g.uniform3f(u.paper, .957, .973, .969); g.uniform1f(u.fxa, this.shots[s.a].fx ?? .5); g.uniform1f(u.fxb, this.shots[s.b].fx ?? .5); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
