// The sky, the sea and the can. One pass draws the can, a second paints the world around it
// and mirrors everything, wordmark included, into the water.
import * as T from '../vendor/three.module.min.js';
import { HOURS } from './data.js';

const FOV = 24, DIST = 0.5 / Math.tan(FOV * Math.PI / 360); // one unit = one screen height
export const CAN_H = 2.77, CAN_W = 1.06;
const DISPLAY = '"Slowsun Display"', BODY = '"Slowsun Body"', ARABIC = '"Slowsun Arabic"';

const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;

const CAN_VERT = `
attribute vec3 tang;varying vec3 N,V,Tn;varying vec2 U;
void main(){vec4 w=modelMatrix*vec4(position,1.);N=mat3(modelMatrix)*normal;Tn=mat3(modelMatrix)*tang;V=cameraPosition-w.xyz;U=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const CAN_FRAG = `
uniform vec3 top,hor,sunC,sea,sunDir;uniform float night,wet,body,rough,time;uniform sampler2D label;varying vec3 N,V,Tn;varying vec2 U;${NOISE}
/* the room the metal sees: sky above, sea below, strips of window with dark between them */
float strip(float a,float c,float w,float s){return smoothstep(w+s,w-s*.4,abs(a-c));}
vec3 env(vec3 r,float s){
  float a=atan(r.x,r.z),y=r.y;
  vec3 lit=mix(vec3(1.),hor,mix(.20,.34,night))*mix(1.16,1.05,night);
  vec3 sk=mix(top,sea,.4);vec3 dark=mix(vec3(dot(sk,vec3(.3,.55,.15))),sk,.62)*.34+.11*night;
  vec3 c=mix(dark,mix(vec3(.72),mix(hor,top,.35),.55)*.70,strip(a,.1,1.15,.9)*.8);
  c=mix(c,lit,strip(a,-1.02,.33,.10+s));
  c=mix(c,lit*.94,strip(a,1.30,.17,.08+s));
  c=mix(c,lit*.8,strip(a,.42,.05,.05+s)*.55);
  c=mix(c,vec3(.02)+top*.08,strip(a,-1.62,.10,.06+s)*.8+strip(a,1.68,.09,.05+s)*.8);
  float back=smoothstep(1.9,2.7,abs(a));
  c=mix(c,mix(hor,sunC,.6)*1.05,back);
  c=mix(c,mix(hor,top,smoothstep(.2,1.,y))*mix(1.,.55,smoothstep(.75,1.,y)),smoothstep(.18,.62+s,y));
  c=mix(c,sea*.45,smoothstep(-.12,-.6-s,y));
  float g=max(dot(normalize(r),normalize(sunDir)),0.);
  return c+sunC*(pow(g,90.)*1.3+pow(g,9.)*.22)*mix(1.,.4,night);
}
vec3 drop(vec2 q,float keep){
  vec2 c=floor(q),f=fract(q)-.5;float h=h1(c+1.7);if(h1(c+9.1)>keep)return vec3(0.);
  float r=.10+.30*h*h;vec2 o=(vec2(h1(c+3.3),h1(c+5.5))-.5)*(1.-2.2*r);vec2 d=(f-o)/r;d.y*=.86;float l=length(d);
  return l<1.?vec3(d,smoothstep(1.,.86,l)):vec3(0.);}
void main(){
  vec3 n=normalize(N),v=normalize(V),t=normalize(Tn),b=normalize(cross(n,t));
  vec2 q=vec2(U.x*3.33,U.y*2.84);vec3 d=vec3(0.);float aa=length(fwidth(q));
  if(wet>0.&&body>.5&&U.y>.05&&U.y<.9){
    d=drop(q*vec2(9.,9.)+vec2(0.,0.),.42)*smoothstep(.12,.03,aa*9.*.3);
    vec3 e=drop(q*24.,.55)*smoothstep(.12,.03,aa*24.*.3);if(d.z<.01)d=e;
    vec3 g=drop(q*58.,.6)*smoothstep(.12,.03,aa*58.*.3);if(d.z<.01)d=g;d.z*=wet;}
  vec4 L=body>.5?texture2D(label,U):vec4(0.);
  float brush=body>.5?(vn(vec2(U.x*7.,U.y*1500.))-.5)*smoothstep(.004,.0008,aa*.2):0.;
  vec3 m=normalize(n+(t*d.x-b*d.y)*d.z*.62);
  float s=mix(rough,.015,max(L.g,d.z));
  vec3 r=reflect(-v,m);r.xz=mat2(cos(brush*.16),-sin(brush*.16),sin(brush*.16),cos(brush*.16))*r.xz;
  vec3 c=env(r,s);float fr=pow(1.-max(dot(m,v),0.),4.);
  c*=.93+brush*.10;
  c=mix(c,sunC*(.80+.42*smoothstep(-.9,.9,r.x-r.y*.4))+env(r,.02)*.10,L.g*.96);
  c=mix(c,vec3(.028,.024,.026)+c*.10,L.r*(1.-fr*.4));
  c=mix(c,c*.72+pow(max(dot(reflect(-v,m),normalize(vec3(-.5,.75,.6))),0.),40.)*1.4+smoothstep(.55,1.,length(d.xy))*-.12,d.z);
  
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;

const VERT = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const FRAG = `
precision highp float;varying vec2 v;
uniform sampler2D can,word;uniform vec3 top,hor,sunC,sea,ink,dyeA,dyeB;uniform vec4 wr;uniform vec3 sun;
uniform float asp,px,hy,time,night,sink,under,steep,flood,wy,cx,cw,canOn,fizz,fall;${NOISE}
vec3 scene(vec2 p,float wo){
  float k=clamp((p.y-hy)/.95,0.,1.);
  vec3 c=mix(hor,top,smoothstep(0.,.72,k));
  if(night>.01){vec2 g=p*46.;vec2 i=floor(g);float s=h1(i+2.);vec2 o=vec2(h1(i),h1(i+7.))*.7+.15;
    float tw=.6+.4*sin(time*1.7+s*40.);c+=step(.93,s)*smoothstep(.075,.0,length(fract(g)-o))*tw*night*smoothstep(.12,.5,k);}
  float d=length(p-sun.xy)-sun.z;
  c=mix(c,sunC,exp(-max(d,0.)*mix(7.,11.,night))*mix(.34,.16,night));
  c=mix(c,sunC,smoothstep(px,-px,d));
  vec2 u=vec2((p.x-wr.x)/wr.y,(p.y-hy+sink)/wr.z);
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)c=mix(c,ink,texture2D(word,u).r*wo);
  return c;}
vec4 bubble(vec2 p,float n,float sp){vec2 g=vec2(p.x*n,p.y*n-time*sp);vec2 i=floor(g);float h=h1(i+n);if(h<.62)return vec4(0.);
  float r=.06+.26*pow(h1(i+4.),3.);vec2 o=vec2(.5+.22*sin(time*1.3+h*30.),.5);float l=length(fract(g)-o)/r;
  float a=smoothstep(1.,.92,l)*(smoothstep(.55,1.,l)*.75+.05)+smoothstep(.28,.0,length((fract(g)-o)/r-vec2(-.35,.4)))*.9;return vec4(vec3(1.),a);}
void main(){
  vec2 p=vec2((v.x-.5)*asp,v.y-.5);vec3 c;float dep=hy-p.y;
  float swell=under>0.?(sin(p.x*5.+time*1.1)*.012+sin(p.x*11.-time*1.7)*.006)*smoothstep(0.,.3,under):0.;dep+=swell;
  if(dep<0.)c=scene(p,1.);
  else{
    float z=1./(dep+.035);
    float w=vn(vec2(p.x*z*1.3+time*.12,z*3.6+time*.9))-.5, w2=vn(vec2(p.x*z*3.6-time*.3,z*9.+time*1.6))-.5;
    vec2 q=vec2(p.x+(w*.42+w2*.16)*dep*1.05,hy+dep*(1.02+w*.5)+.002);
    vec3 r=scene(q,.92*(1.-smoothstep(.015,.17,dep)));float f=smoothstep(0.,.42,dep);
    c=mix(r,sea,mix(.14,.88,f));
    c=mix(c,mix(hor,sunC,.35),smoothstep(.27,.40,w2*.7+w*.5)*.38*(1.-smoothstep(0.,.24,dep)));
    c=mix(c,hor,smoothstep(.006,0.,dep)*.35);
    if(under>0.){
      float dp=clamp(dep/1.1,0.,1.);
      vec3 u=mix(mix(sea,hor,.75),mix(sea,hor,.16),smoothstep(0.,.75,dp));
      float ray=pow(vn(vec2((p.x*.9+dep*.35)*7.,time*.25)),3.);u+=hor*ray*.28*(1.-smoothstep(0.,.9,dp));
      u=mix(u,vec3(1.),smoothstep(.007,.0,dep)*.55);
      c=mix(c,u,smoothstep(.0,.35,under));}
  }
  /* the can stands in the water: above its own waterline we see it, below we see its reflection */
  if(canOn>.5){
    float e=clamp((p.x-cx)/(cw*.5),-1.,1.);
    float line=wy-.034*sqrt(1.-e*e)*cw/.27+sin(p.x*30.+time*2.)*.0014;
    float dd=line-p.y;
    if(dd<0.){vec4 k=texture2D(can,v);c=c*(1.-k.a)+k.rgb;}
    else{float a=abs(p.x-cx)/(cw*.5);
      float w=(vn(vec2(p.x*22.,dd*46.+time*1.4))-.5);
      vec2 q=vec2(p.x+w*(.006+dd*.32),line+dd*(1.+w*.3));
      vec4 k=texture2D(can,vec2(q.x/asp+.5,q.y+.5));float o=(1.-smoothstep(.0,fall,dd))*.78;
      c=c*(1.-k.a*o)+mix(k.rgb,sea*k.a,.25)*o;
      float ring=length(vec2(p.x-cx,(p.y-wy)*3.4))/(cw*.5);
      float rr=sin(ring*17.-time*2.4)*.5+.5;c=mix(c,mix(hor,vec3(1.),.35),smoothstep(.80,1.,rr)*smoothstep(2.3,1.02,ring)*step(1.,ring)*.42);
      c=mix(c,vec3(1.),smoothstep(.0045,0.,dd)*step(a,1.)*.55);}
  }
  /* nine hours in cold water: colour leaves the flowers */
  if(steep>0.){
    vec2 q=p-vec2(0.,.62);float t=time*.05+steep*1.6;
    vec2 w=vec2(fbm(p*1.7+vec2(0.,t)),fbm(p*1.7+vec2(5.2,1.3-t)));
    vec2 w2=vec2(fbm(p*2.1+3.2*w+vec2(1.7,9.2)+t*.6),fbm(p*2.1+3.2*w+vec2(8.3,2.8)-t*.4));
    float n=fbm(p*1.9+2.9*w2);
    float reach=.12+steep*1.72;
    float d=reach-length(q*vec2(.95,.78))+(n-.5)*1.25*smoothstep(0.,.25,steep)+(w2.x-.5)*.5*smoothstep(0.,.2,steep);
    float m=smoothstep(.0,.42,d);
    vec3 dy=mix(dyeB*.62,dyeB,smoothstep(.25,.75,n));dy=mix(dy,dyeA,smoothstep(.45,.95,w2.y+(.5-m)*.35)*.85);
    dy=mix(dy,vec3(1.,.86,.74),pow(clamp(w2.x*n*1.7,0.,1.),4.)*.55);
    c=mix(c,dy,m*.97);
    if(fizz>0.){vec4 b=bubble(p,7.,1.5);c=mix(c,b.rgb,b.a*fizz*.8);b=bubble(p+3.,15.,2.8);c=mix(c,b.rgb,b.a*fizz*.6);b=bubble(p+9.,30.,4.4);c=mix(c,b.rgb,b.a*fizz*.5);}
    c=mix(c,dyeB,flood);
  }
  c+=(h1(gl_FragCoord.xy+fract(time)*7.)-.5)*.018*(1.-flood);
  gl_FragColor=vec4(c,1.);}`;

const lathe = [[0, -1.36], [.36, -1.36], [.405, -1.42], [.44, -1.405], [.5, -1.33], [.525, -1.27], [.53, -1.2], [.53, -.6], [.53, 0], [.53, .6], [.53, 1.06], [.526, 1.12], [.505, 1.2], [.472, 1.27], [.46, 1.31], [.463, 1.335], [.476, 1.35]];

function art(k) { // red = black ink, green = the polished disc
  const W = 2048, H = 1747, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), f = HOURS[k], m = W / 2, line = 1000;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
  const txt = (s, y, px, face = BODY, w = 600, X = m) => { x.font = `${w} ${px}px ${face}`; x.textAlign = 'center'; x.fillStyle = '#f00'; x.fillText(s, X, y); };
  // wordmark, its o cut from the same disc
  x.font = `600 176px ${DISPLAY}`; x.textAlign = 'left'; x.fillStyle = '#f00';
  const a = x.measureText('sl').width, o = 176 * .488, b = x.measureText('wsun').width, x0 = m - (a + o + b) / 2;
  x.fillText('sl', x0, 440); x.fillText('wsun', x0 + a + o, 440);
  x.beginPath(); x.arc(x0 + a + o / 2, 440 - 176 * .268, 176 * .252, 0, 7); x.fillStyle = '#0f0'; x.fill();
  // where the sun is when you open this one
  x.fillStyle = '#0f0'; x.save(); x.beginPath(); x.rect(0, 480, W, line - 480); x.clip();
  const [sy, sr] = [[735, 178], [1000, 268], [1150, 300], [735, 165]][k];
  x.beginPath(); x.arc(m, sy, sr, 0, 7); x.fill();
  if (k === 3) { x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.beginPath(); x.arc(m + 74, sy - 34, 142, 0, 7); x.fill(); x.globalCompositeOperation = 'lighter'; }
  x.restore();
  x.fillStyle = '#f00'; x.fillRect(m - 330, line, 660, 7);
  const half = [90, 268, 255, 70][k]; x.fillStyle = '#0f0';
  for (let i = 0; i < 5; i++) { const w = half * (1 - i * .17) * (i % 2 ? .82 : 1); x.beginPath(); x.roundRect(m - w + (i % 2 ? 22 : -8), line + 24 + i * 25, w * 2, 13 - i * 1.4, 7); x.fill(); }
  txt(f.name, 1272, 124, DISPLAY); txt('with ' + f.mate, 1342, 47); txt('Open ' + f.can, 1400, 47);
  txt('Sparkling herbal drink', 1492, 41); x.direction = 'rtl'; txt('مشروب أعشاب فوار', 1545, 41, ARABIC, 500); x.direction = 'ltr'; txt('250 ml', 1608, 41);
  for (const X of [0, W]) { txt('Steeped cold', 620, 84, DISPLAY, 600, X); txt('for nine hours', 710, 84, DISPLAY, 600, X); ['No caffeine.', 'No alcohol.', 'No printed colour.', 'The sky does that.'].forEach((s, i) => txt(s, 850 + i * 62, 46, BODY, 600, X)); }
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return t;
}

export function makeWorld(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  gl.outputColorSpace = T.LinearSRGBColorSpace; gl.setClearColor(0, 0);
  const cam = new T.PerspectiveCamera(FOV, 1, .05, 20); cam.position.z = DIST;
  const V = () => ({ value: new T.Vector3() }), F = (v = 0) => ({ value: v });
  const sky = { top: V(), hor: V(), sunC: V(), sea: V(), night: F(), time: F() };

  /* the can */
  const canScene = new T.Scene, spin = new T.Group, pose = new T.Group; pose.add(spin); canScene.add(pose);
  const labels = HOURS.map((_, i) => art(i)), shared = { ...sky, sunDir: V(), wet: F(1) };
  const metal = (rough, body = 0) => new T.ShaderMaterial({ vertexShader: CAN_VERT, fragmentShader: CAN_FRAG, side: T.DoubleSide, uniforms: { ...shared, rough: F(rough), body: F(body), label: { value: labels[0] } } });
  const put = (g, m, set) => { const n = g.attributes.normal, t = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const X = n.getX(i), Z = n.getZ(i), l = Math.hypot(X, Z) || 1; t[i * 3] = l === 1 && !X && !Z ? 1 : Z / l; t[i * 3 + 2] = -X / l; } g.setAttribute('tang', new T.BufferAttribute(t, 3)); const o = new T.Mesh(g, m); set?.(o); spin.add(o); return o; };
  const skin = metal(.13, 1), steel = metal(.05), dull = metal(.2);
  { const g = new T.LatheGeometry(lathe.map(a => new T.Vector2(...a)), 160, -Math.PI, Math.PI * 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, (p.getY(i) + 1.42) / 2.84); put(g, skin); }
  const flat = o => o.rotation.x = -Math.PI / 2;
  put(new T.TorusGeometry(.468, .016, 14, 96), steel, o => { flat(o); o.position.y = 1.36; });
  put(new T.CylinderGeometry(.455, .425, .075, 72, 1, true), steel, o => o.position.y = 1.325);
  put(new T.CircleGeometry(.43, 72), dull, o => { flat(o); o.position.y = 1.292; });
  put(new T.TorusGeometry(.385, .011, 10, 80), steel, o => { flat(o); o.position.y = 1.294; });
  put(new T.TorusGeometry(1, .03, 6, 60), steel, o => { flat(o); o.scale.set(.155, .19, .2); o.position.set(0, 1.297, .17); });
  { const s = new T.Shape; s.absellipse(0, 0, .105, .17, 0, Math.PI * 2); const h = new T.Path; h.absellipse(0, .065, .062, .062, 0, Math.PI * 2, true); s.holes.push(h);
    put(new T.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .008, bevelThickness: .007, bevelSegments: 3, curveSegments: 28 }), steel, o => { flat(o); o.position.set(0, 1.312, -.08); }); }

  /* the world */
  const rt = new T.WebGLRenderTarget(4, 4, { samples: 4, depthBuffer: true });
  const blank = new T.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const u = { ...sky, ink: V(), dyeA: V(), dyeB: V(), can: { value: rt.texture }, word: { value: blank }, wr: { value: new T.Vector4(0, 1, 1, 0) }, sun: V(), asp: F(1), px: F(.001), hy: F(), sink: F(), under: F(), steep: F(), flood: F(), wy: F(), cx: F(), cw: F(.2), canOn: F(1), fizz: F(), fall: F(.42) };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, depthTest: false }));
  quad.frustumCulled = false; const world = new T.Scene; world.add(quad); const flatCam = new T.OrthographicCamera;

  const words = {}; let asp = 1, w = 1, h = 1, dpr = 1;
  /* lines: [text, x, baseline, em] in screen heights. A tilde leaves the gap where the sun sits. */
  function setWord(key, lines) {
    words[key]?.tex.dispose();
    const m = document.createElement('canvas').getContext('2d'); m.font = `600 100px ${DISPLAY}`;
    const wide = s => [...s.split('~')].reduce((a, t) => a + m.measureText(t).width / 100, 0) + (s.split('~').length - 1) * .488;
    const x0 = Math.min(...lines.map(l => l[1])), x1 = Math.max(...lines.map(l => l[1] + wide(l[0]) * l[3])), hh = Math.max(...lines.map(l => l[2] + l[3] * .8));
    const res = Math.min(h * dpr * 1.1, 4000 / (x1 - x0)), c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * res); c.height = Math.ceil(hh * res);
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff';
    for (const [s, X, b, em] of lines) { x.font = `600 ${em * res}px ${DISPLAY}`; let at = (X - x0) * res; s.split('~').forEach((t, i) => { if (i) at += .488 * em * res; x.fillText(t, at, c.height - b * res); at += x.measureText(t).width; }); }
    const tex = new T.CanvasTexture(c); tex.generateMipmaps = false; tex.minFilter = T.LinearFilter; words[key] = { tex, r: [x0, x1 - x0, hh] };
  }
  const setSky = s => { for (const k of ['top', 'hor', 'sea']) sky[k].value.set(...s[k]); sky.sunC.value.set(...s.sun); sky.night.value = s.night; };
  const place = c => { const k = c.h / CAN_H; pose.scale.setScalar(k); pose.position.set(c.x, c.y, 0); pose.rotation.set(c.rx || 0, 0, c.rz || 0); spin.rotation.y = c.spin || 0; skin.uniforms.label.value = labels[c.label]; shared.wet.value = c.wet ?? 1; };
  return {
    setWord,
    size(W, H, d) { w = W; h = H; dpr = d; asp = W / H; gl.setPixelRatio(d); gl.setSize(W, H, false); rt.setSize(Math.round(W * d), Math.round(H * d)); cam.aspect = asp; cam.updateProjectionMatrix(); u.asp.value = asp; u.px.value = .75 / (H * d); },
    /* a cut-out of each can under its own sky, for the box */
    stills(skies) {
      gl.setPixelRatio(1); gl.setSize(300, 720, false); cam.aspect = 300 / 720; cam.updateProjectionMatrix(); gl.setRenderTarget(null);
      return HOURS.map((_, i) => { setSky(skies[i + 1]); shared.sunDir.value.set(.6, .3, -.6); place({ h: .93, x: 0, y: 0, rx: .06, label: i, wet: 1 }); gl.render(canScene, cam); return canvas.toDataURL('image/png'); });
    },
    draw(s) {
      setSky(s.sky); sky.time.value = s.time;
      u.ink.value.set(...s.sky.ink); u.dyeA.value.set(...s.dye[0]); u.dyeB.value.set(...s.dye[1]);
      const W = words[s.word]; if (W) { u.word.value = W.tex; u.wr.value.set(W.r[0], W.r[1], W.r[2], 0); }
      u.sun.value.set(...s.sun); for (const k of ['hy', 'sink', 'under', 'steep', 'flood', 'wy', 'fizz', 'fall']) u[k].value = s[k];
      u.canOn.value = s.can.on ? 1 : 0; u.cx.value = s.can.x; u.cw.value = s.can.h / CAN_H * CAN_W;
      if (s.can.on) { shared.sunDir.value.set(s.sun[0] - s.can.x, s.sun[1] - s.can.y + .1, s.glint ?? -.45); place(s.can); gl.setRenderTarget(rt); gl.clear(); gl.render(canScene, cam); gl.setRenderTarget(null); }
      gl.render(world, flatCam);
    },
  };
}
