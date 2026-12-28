// Path-traced stills made to move. Each scene ships three pictures: colour, depth, and a mask of what may move
// (red = leaves, green = water, blue = wheels). Everything below runs on the graphics card.
const VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const NOISE = `float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}`;
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,Ad,Am,B,Bd,Bm,Rp;uniform float mixv,asp,t,fade,shift,lensT,fxa,fxb,q;uniform vec3 ca,cb,paper;uniform vec2 ptr,lens;
uniform vec4 wa,wb;uniform vec4 sa,sb;uniform vec4 ra,rb;` + NOISE + `
vec2 fit(vec2 u,float fx){float a=asp/(16./9.);if(a>1.)u.y=(u.y-.5)/a+.5;else u.x=(u.x-.5)*a+clamp(fx,a*.5,1.-a*.5);return u;}
vec2 at(vec2 u,vec3 c,float l){return (u-.5)/(1.+c.z*(.45+.55*l))+.5+(l-.45)*c.xy*.62;}
// parallax occlusion mapping: walk from near to far and stop at the first surface the ray meets
vec2 pom(sampler2D D,vec2 u,vec3 c){float l=1.,pl=1.,pd=0.,d=0.;vec2 p=u;for(int i=0;i<18;i++){p=at(u,c,l);d=texture2D(D,p).r;if(d>=l)break;pl=l;pd=d;l-=1./17.;}
l=max(l,0.);for(int i=0;i<5;i++){float x=(pl+l)*.5;if(texture2D(D,at(u,c,x)).r>=x)l=x;else pl=x;}return clamp(at(u,c,(pl+l)*.5),.003,.997);}
// wind: slow gusts travel across the frame, leaves flutter on top of them
vec2 wind(vec2 u,float m,float k){float g=smoothstep(.30,.75,n(vec2(u.x*2.6-t*.42,u.y*1.4+t*.05)));vec2 f=vec2(n(u*vec2(34.,30.)+t*1.5),n(u*vec2(30.,36.)-t*1.3+9.))-.5;return m*k*(vec2(.0042,.0010)*(g-.35)*sin(t*1.1+u.x*17.+u.y*5.)+f*.0034*(.35+g));}
// flow map: two copies of the drift, half a cycle apart, so the water never jumps
vec2 flow(vec2 u){vec2 d=normalize(vec2(1.,.16+.5*(n(u*5.)-.5)));float p0=fract(t*.22),p1=fract(t*.22+.5),w=abs(p0-.5)*2.;vec2 s=u*vec2(60.,95.);float a=n(s-d*p0*5.),b=n(s-d*p1*5.),a2=n(s.yx-d*p0*5.),b2=n(s.yx-d*p1*5.);return (vec2(mix(a,b,w),mix(a2,b2,w))-.5);}
// smoke and road dust: a few slices through moving noise, hidden behind whatever is nearer
float smoke(vec2 u,vec4 s,float d){if(s.w<=0.)return 0.;vec2 p=(u-s.xy)/s.z;float a=0.;for(int i=0;i<6;i++){float z=float(i)/6.;vec2 o=p*vec2(1.7,2.6)+vec2(t*(.55+z*.2),-t*.16-z*3.);float c=fb(o+fb(o*1.7+z*5.)*.8);float body=smoothstep(1.,.0,length(vec2((p.x+.55)*.62,p.y*1.25-.30*max(-p.x,0.))));a+=smoothstep(.38,.76,c)*body*(1.-a)*.36;}return a*s.w*smoothstep(.62,.40,d);}
vec3 shot(sampler2D C,sampler2D D,sampler2D M,vec2 u0,vec3 c,vec4 w,vec4 s,vec4 r){
 vec2 u=pom(D,u0,c);vec3 m=texture2D(M,u).rgb;float d=texture2D(D,u).r;
 vec2 e=wind(u,m.r,w.x);float mw=m.g*w.y;vec2 fl=vec2(0.);vec2 g=vec2(0.);
 if(mw>.02){vec2 px=vec2(1./192.,1./108.);g=vec2(texture2D(Rp,u+vec2(px.x,0.)).r-texture2D(Rp,u-vec2(px.x,0.)).r,texture2D(Rp,u+vec2(0.,px.y)).r-texture2D(Rp,u-vec2(0.,px.y)).r);fl=flow(u);e+=mw*(g*.030+fl*.0022);}
 float far=1.-smoothstep(.05,.5,d);e.x+=(n(vec2(u.x*42.,u.y*70.-t*2.6))-.5)*.0040*w.z*(.35+.65*far)*(1.-smoothstep(.30,.80,u.y));
 vec3 o=texture2D(C,clamp(u+e,.002,.998)).rgb;
 if(mw>.02){float lum=dot(o,vec3(.3,.6,.1));o+=mw*vec3(.95,1.,1.)*(max(0.,g.x*.9+g.y*1.6)*1.5+smoothstep(.20,.42,fl.x+fl.y)*.16)*(.35+lum);}
 if(r.w>0.){vec2 sd=(r.xy-u)/12.;float acc=0.,j=h(gl_FragCoord.xy)*.9;for(int i=0;i<12;i++){vec2 k=u+sd*(float(i)+j)*.92;vec3 x=texture2D(C,clamp(k,.003,.997)).rgb;float sk=1.-smoothstep(.008,.05,texture2D(D,clamp(k,.003,.997)).r);acc+=sk*smoothstep(.55,1.,x.g)*(1.-float(i)/16.);}
  float br=.72+.45*n(vec2(atan(u.y-r.y,u.x-r.x)*9.,t*.12));o+=vec3(1.,.84,.58)*acc/12.*r.w*br*exp(-length((u-r.xy)*vec2(1.,.7))*1.5);}
 if(w.w>0.){float dl=fb(vec2(u.x*3.2+t*.05,u.y*5.-t*.035))*fb(vec2(u.x*6.-t*.03,u.y*3.));o+=vec3(1.,.90,.74)*max(0.,dl-.16)*.55*w.w*(1.-smoothstep(.10,.75,d));float hot=smoothstep(.88,1.,dot(o,vec3(.33)));o+=hot*.12*(n(vec2(t*7.,floor(u.x*9.)))-.3);}
 float k=smoke(u,s,d);o=mix(o,vec3(.86,.82,.75)*(.62+.45*smoothstep(-.2,.7,u.y)),k);return o;}
vec3 ramp(float x){x=clamp(x,0.,1.);vec3 a=vec3(.05,.25,.48),b=vec3(.16,.62,.72),c=vec3(.96,.80,.32),d=vec3(.86,.22,.10);return x<.33?mix(a,b,x/.33):x<.66?mix(b,c,(x-.33)/.33):mix(c,d,(x-.66)/.34);}
void main(){vec2 u=v;u.x-=shift;float f=0.,e=mixv*1.25-.12,m=0.;if(mixv>.0005){f=fb(v*vec2(asp,1.)*3.2)*.55+v.x*.45;m=1.-smoothstep(e-.05,e+.05,f);}
vec3 c=vec3(0.);if(m<.999)c=shot(A,Ad,Am,fit(u,fxa),ca+vec3(ptr,0.),wa,sa,ra);if(m>.001)c=mix(c,shot(B,Bd,Bm,fit(u,fxb),cb+vec3(ptr,0.),wb,sb,rb),m);
if(mixv>.0005&&mixv<.9995)c=mix(c,vec3(.94,.98,1.),(1.-smoothstep(0.,.055,abs(f-e)))*.75);
if(lensT>-90.){vec2 q0=(v-lens)*vec2(asp,1.);float r=length(q0);if(r<.16){float l=dot(c,vec3(.3,.6,.1));float red=clamp((c.r-max(c.g,c.b))*2.2,0.,1.);vec3 th=ramp((lensT-4.)/34.+(l-.45)*.30-red*.05);c=mix(c,th*(.72+.5*l),1.-smoothstep(.146,.150,r));c=mix(c,vec3(1.),1.-smoothstep(0.,.004,abs(r-.148)));}}
c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.022;if(fade>0.){float pf=smoothstep(.30,.62,v.x+(fb(v*3.)-.5)*.05);c=mix(c,paper,(1.-pf)*fade);}
gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
// dust in the light: points drift on slow noise, blur with distance, and pass behind nearer things
const PV = `attribute vec4 s;uniform float t,H,amt,fade;uniform vec2 ptr;varying float a,z;void main(){z=s.z;vec2 p=s.xy+vec2(t*(.006+.010*s.w),-t*(.003+.006*s.w))*(.5+z);p+=.018*vec2(sin(t*.31+s.w*40.),cos(t*.27+s.w*61.));p=fract(p);p+=ptr*(z-.45)*-1.6;gl_Position=vec4(p*2.-1.,0.,1.);float tw=.45+.55*sin(t*(.6+s.w)+s.w*90.);a=tw*amt*(.25+.75*z)*mix(1.,smoothstep(.46,.66,p.x),fade);gl_PointSize=H*(.0022+.0095*z*z*(.4+s.w));}`;
const PF = `precision mediump float;varying float a,z;uniform vec3 tint;void main(){float r=length(gl_PointCoord-.5)*2.;float k=(1.-smoothstep(mix(.0,.5,z),1.,r))*a;gl_FragColor=vec4(tint*k,0.);}`;
// what moves in each scene. wind, water, heat haze, lit dust | smoke x, y, size, amount | sun x, y, -, shafts | motes amount and colour
export const FX = {
  farm: { w: [1, 0, .15, 0], s: [0, 0, 1, 0], r: [.13, 1.0, 0, .55], m: [.34, 1, .86, .55] }, pack: { w: [.8, 1, .1, 0], s: [0, 0, 1, 0], r: [0, 0, 0, 0], m: [.09, .9, .97, 1] },
  road: { w: [.7, 0, .7, 0], s: [.47, .17, .42, 1.7], r: [0, 0, 0, 0], m: [.05, 1, .95, .85] }, dock: { w: [.7, 0, 1.25, 0], s: [.12, .18, .36, .9], r: [0, 0, 0, 0], m: [.15, 1, .92, .75] }, mandi: { w: [0, 0, 0, 1], s: [0, 0, 1, 0], r: [0, 0, 0, 0], m: [.36, 1, .84, .60] } };
const OFF = { w: [0, 0, 0, 0], s: [0, 0, 1, 0], r: [0, 0, 0, 0], m: [0, 1, 1, 1] }, RW = 192, RH = 108;
export class Film {
  constructor(canvas, shots, base = 'img/') {
    this.c = canvas; this.shots = shots; this.base = base; this.tex = {}; this.ok = false; this.live = true; this.scale = 1; this.s = { a: 0, b: 0, mix: 0, ca: [0, 0, 0], cb: [0, 0, 0], fade: 0, shift: 0, lensT: -99 }; this.ptr = [0, 0]; this.pt = [0, 0]; this.lens = [.5, .5];
    const g = this.g = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!g) return;
    const prog = (v, f, at) => { const p = g.createProgram(); for (const [ty, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(ty); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); g.attachShader(p, o); } g.bindAttribLocation(p, 0, at); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k] = g.getUniformLocation(p, k); } return { p, u }; };
    try { this.q = prog(VS, FS, 'p'); this.d = prog(PV, PF, 's'); } catch (e) { console.warn('film off', e); return; }
    const buf = a => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.STATIC_DRAW); return b; }; this.quad = buf([-1, -1, 3, -1, -1, 3]); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, P = []; for (let i = 0; i < 260; i++) P.push(r(), r(), Math.pow(r(), 1.6), r()); this.pts = buf(P); g.enableVertexAttribArray(0);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1); this.h0 = new Float32Array(RW * RH); this.h1 = new Float32Array(RW * RH); this.hb = new Uint8Array(RW * RH).fill(128); this.rt = this.make(); this.ok = true; this.size();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; canvas.parentElement.classList.add('nofilm'); });
  }
  make() { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; }
  load(i) { const n = this.shots[i].id; return this.tex[n] ||= Promise.all(['', '_d', '_m'].map(f => new Promise((ok, no) => { const im = new Image; im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => ok(im)); im.onerror = no; im.src = this.base + n + f + '.webp'; }))).then(([a, d, m]) => this.ok ? this.tex[n] = { a: this.up(a), d: this.up(d), m: this.up(m) } : null); }
  up(im) { const g = this.g, t = this.make(); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); return t; }
  ready(i) { const x = this.tex[this.shots[i].id]; return x && x.a ? x : null; }
  size() { const d = Math.min(devicePixelRatio || 1, 1.5) * this.scale, w = Math.round(this.c.clientWidth * d), h = Math.round(this.c.clientHeight * d); if (w && (this.c.width !== w || this.c.height !== h)) { this.c.width = w; this.c.height = h; return true; } }
  // ripple simulation: the wave equation on a small grid. drop() disturbs it, the shader reads the slope.
  drop(x, y, k = 1, r = 2) { const X = Math.round(x * RW), Y = Math.round(y * RH); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = X + i, b = Y + j; if (a > 0 && b > 0 && a < RW - 1 && b < RH - 1 && i * i + j * j <= r * r) this.h1[b * RW + a] -= k * (1 - Math.hypot(i, j) / (r + 1)); } }
  waves() { const a = this.h0, b = this.h1; for (let y = 1; y < RH - 1; y++) for (let x = 1, i = y * RW + 1; x < RW - 1; x++, i++) a[i] = ((b[i - 1] + b[i + 1] + b[i - RW] + b[i + RW]) * .5 - a[i]) * .982; this.h0 = b; this.h1 = a; for (let i = 0; i < a.length; i++) this.hb[i] = Math.max(0, Math.min(255, 128 + a[i] * 70)); }
  toImage(x, y, i = this.s.a) { const a = (this.c.width / this.c.height) / (16 / 9), fx = this.shots[i].fx ?? .5; x -= this.s.shift; if (a > 1) y = (y - .5) / a + .5; else x = (x - .5) * a + Math.max(a * .5, Math.min(1 - a * .5, fx)); const c = this.s.ca, z = 1 + c[2] * .85; return [(x - .5) / z + .5 + .17 * c[0], (y - .5) / z + .5 + .17 * c[1]]; }
  draw(time = 0) {
    if (!this.ok) return; const g = this.g, s = this.s, u = this.q.u; let A = this.ready(s.a), B = this.ready(s.b), mix = s.mix; if (!A && !B) return; if (!A) A = B; if (!B) { B = A; mix = 0; } const T = this.live ? time % 1000 : 0, fa = this.live ? FX[this.shots[s.a].id] || OFF : OFF, fb = this.live ? FX[this.shots[s.b].id] || OFF : OFF;
    g.viewport(0, 0, this.c.width, this.c.height); g.disable(g.BLEND); g.useProgram(this.q.p);
    const wet = fa.w[1] || (mix > 0 && fb.w[1]); if (wet) { if (Math.random() < .10) this.drop(.12 + Math.random() * .8, .14 + Math.random() * .22, .8 + Math.random(), 1); this.waves(); g.activeTexture(g.TEXTURE6); g.bindTexture(g.TEXTURE_2D, this.rt); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, RW, RH, 0, g.LUMINANCE, g.UNSIGNED_BYTE, this.hb); }
    [A.a, A.d, A.m, B.a, B.d, B.m, this.rt].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }); ['A', 'Ad', 'Am', 'B', 'Bd', 'Bm', 'Rp'].forEach((k, i) => g.uniform1i(u[k], i));
    const f = { mixv: mix, asp: this.c.width / this.c.height, t: T, fade: s.fade, shift: s.shift, lensT: s.lensT, fxa: this.shots[s.a].fx ?? .5, fxb: this.shots[s.b].fx ?? .5 }; for (const k in f) g.uniform1f(u[k], f[k]); g.uniform3fv(u.ca, s.ca); g.uniform3fv(u.cb, s.cb); g.uniform2fv(u.ptr, this.ptr); g.uniform2fv(u.lens, this.lens); g.uniform3f(u.paper, .957, .973, .969); g.uniform4fv(u.wa, fa.w); g.uniform4fv(u.wb, fb.w); g.uniform4fv(u.sa, fa.s); g.uniform4fv(u.sb, fb.s); g.uniform4fv(u.ra, fa.r); g.uniform4fv(u.rb, fb.r);
    g.bindBuffer(g.ARRAY_BUFFER, this.quad); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3);
    const m = fa.m.map((x, i) => x + (fb.m[i] - x) * mix); if (m[0] > .01) { const d = this.d.u; g.useProgram(this.d.p); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.uniform1f(d.t, T); g.uniform1f(d.H, this.c.height); g.uniform1f(d.amt, m[0]); g.uniform1f(d.fade, s.fade); g.uniform2fv(d.ptr, this.ptr); g.uniform3f(d.tint, m[1], m[2], m[3]); g.bindBuffer(g.ARRAY_BUFFER, this.pts); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0); g.drawArrays(g.POINTS, 0, 260); }
  }
}
