import { SKY, HOURS, CITIES, sunset } from './data.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (v, a, b) => clamp((v - a) / (b - a));
const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- colour: skies blend in OKLab so dusk stays clean ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, gam = c => c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055;
const lab = h => { const [r, g, b] = hex(h).map(lin), l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s]; };
const rgb = ([L, a, b]) => { const l = (L + .3963 * a + .2158 * b) ** 3, m = (L - .1056 * a - .0639 * b) ** 3, s = (L - .0895 * a - 1.2915 * b) ** 3; return [4.0767 * l - 3.3077 * m + .231 * s, -1.2684 * l + 2.6098 * m - .3413 * s, -.0042 * l - .7034 * m + 1.7076 * s].map(v => clamp(gam(clamp(v)))); };
const PARTS = ['top', 'hor', 'sun', 'sea', 'ink'], LABS = SKY.map(s => Object.fromEntries(PARTS.map(k => [k, lab(s[k])])));
function skyAt(t) {
  t = clamp(t, 0, 4); const i = Math.min(3, Math.floor(t)), f = t - i, o = { night: mix(SKY[i].night, SKY[i + 1].night, f) };
  for (const k of PARTS) { const g = k === 'ink' ? ease(ramp(f, .4, .6)) : f; o[k] = rgb(LABS[i][k].map((v, n) => mix(v, LABS[i + 1][k][n], g))); }
  return o;
}
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;

/* ---------- time ---------- */
const clockIn = (d, tz) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(d).replace(/\s/, ' ').toLowerCase();
const dayIn = (d, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: tz }).formatToParts(d).map(q => [q.type, +q.value])); return [p.year, p.month - 1, p.day]; };
const [, lat0, lon0, tz0] = CITIES[0], cairo = sunset(...dayIn(new Date, tz0), lat0, lon0);
const timeAt = t => { t = clamp(t, 0, 4); const i = Math.min(3, Math.floor(t)); return clockIn(new Date(+cairo + mix(SKY[i].at, SKY[i + 1].at, t - i) * 6e4), tz0); };

/* ---------- markup from data ---------- */
$('#hourpin').innerHTML = HOURS.map((h, i) => `<article class="hour ${i % 2 ? 'r' : 'l'}" data-h="${i}"><h2>${h.name}</h2><strong>With ${h.mate}. Open it ${h.when}.</strong><p>${h.line}</p><button class="btn" data-four="${i}">Add four to the box</button></article>`).join('');
$('#facts').innerHTML = HOURS.map(h => `<tr><th scope="row">${h.name}</th><td>${h.mate}, cold water, bubbles</td><td class="n">${h.sugar} g</td><td class="n">${h.kcal} kcal</td></tr>`).join('');

/* ---------- box of twelve ---------- */
const GROUND = SKY.slice(1).map((s, i) => [[s.top, s.ink], [s.top, s.ink], [s.top, s.ink], ['#07151f', s.ink]][i]);
const SETS = { 'One evening': [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3], 'All at sunset': Array(12).fill(1), 'Up late': [1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3] };
let box = [...SETS['One evening']], stills = [], picked = 0;
try { const b = JSON.parse(localStorage.getItem('slowsun-box')); if (Array.isArray(b) && b.length === 12 && b.every(n => n >= 0 && n < 4)) { box = b.map(Number); picked = 12; } } catch {}
$('#twelve').innerHTML = box.map((_, i) => `<button class="slot" data-slot="${i}"><img alt="" width="300" height="720"><span></span></button>`).join('');
$('#sets').innerHTML = Object.keys(SETS).map(k => `<button data-set="${k}">${k}</button>`).join('');
function paint(changed = []) {
  $$('.slot').forEach((b, i) => { const k = box[i], h = HOURS[k]; b.style.setProperty('--c', GROUND[k][0]); b.style.setProperty('--k', GROUND[k][1]); b.setAttribute('aria-label', `Can ${i + 1}: ${h.name}. Change flavour`); b.lastChild.textContent = h.name; if (stills[k]) b.firstChild.src = stills[k];
    if (changed.includes(i)) { b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); } });
  const n = HOURS.map((_, k) => box.filter(b => b === k).length);
  $('#tally').textContent = HOURS.map((h, k) => n[k] && `${n[k]} ${h.name.toLowerCase()}`).filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.';
  $('#count').textContent = picked;
}
$('#twelve').onclick = e => { const b = e.target.closest('.slot'); if (!b) return; const i = +b.dataset.slot; box[i] = (box[i] + 1) % 4; picked = 12; $('#kept').textContent = ''; paint([i]); };
$('#sets').onclick = e => { const s = SETS[e.target.dataset.set]; if (!s) return; const ch = s.flatMap((v, i) => v !== box[i] ? [i] : []); box = [...s]; picked = 12; $('#kept').textContent = ''; paint(ch); };
$('#hourpin').onclick = e => { const b = e.target.closest('[data-four]'); if (!b) return; const k = +b.dataset.four; if (picked >= 12) picked = 0; for (let i = 0; i < 4; i++) box[picked + i] = k; picked += 4; paint(); b.textContent = picked === 12 ? 'Added. Your box is full' : `Added. ${12 - picked} to go`; setTimeout(() => b.textContent = 'Add four to the box', 2400); };
$('#keep').onclick = () => { let ok = true; try { localStorage.setItem('slowsun-box', JSON.stringify(box)); } catch { ok = false; } picked = 12; paint(); $('#kept').textContent = ok ? 'Saved in this browser. slowsun is a concept, so nothing ships.' : 'This browser would not save it. slowsun is a concept, so nothing ships either way.'; };
paint();

/* ---------- opening time ---------- */
{
  const sel = $('#city'), day = $('#day'), svg = $('#curve'), NS = 'http://www.w3.org/2000/svg';
  sel.innerHTML = CITIES.map((c, i) => `<option value="${i}">${c[0]}</option>`).join('');
  const now = new Date, year = dayIn(now, tz0)[0], fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const today = () => { const [y, m, d] = dayIn(new Date, CITIES[sel.value][3]); return Math.min(364, Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 1)) / 864e5)); };
  const at = i => { const c = CITIES[sel.value], u = new Date(Date.UTC(year, 0, 1 + i)); return sunset(year, u.getUTCMonth(), u.getUTCDate(), c[1], c[2]); };
  const mins = (d, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz }).formatToParts(d).map(q => [q.type, +q.value])); return p.hour * 60 + p.minute + d.getUTCSeconds() / 60; };
  let ys = [], lo, hi;
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t) e.textContent = t; svg.append(e); return e; };
  function curve() {
    const c = CITIES[sel.value], W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    ys = Array.from({ length: 365 }, (_, i) => mins(at(i), c[3])); lo = Math.min(...ys); hi = Math.max(...ys);
    const y = m => H * .56 - (m - lo) / Math.max(60, hi - lo) * H * .40; svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = ys.map((m, i) => `${(i / 364 * W).toFixed(1)} ${y(m).toFixed(1)}`).join('L');
    el('path', { d: `M0 ${H}L${pts}L${W} ${H}Z`, fill: 'var(--glow)' });
    const i = +day.value, r = Math.min(46, W * .06);
    el('circle', { cx: clamp(i / 364 * W, r + 8, W - r - 8), cy: y(ys[i]), r, fill: 'var(--amber)' });
    if (W > 820) for (let k = 1; k < 365; k++) { const j = ys[k] - ys[k - 1]; if (Math.abs(j) > 40) el('text', { x: k / 364 * W + (j > 0 ? -12 : 12), y: y(Math.max(ys[k], ys[k - 1])) + 6, 'text-anchor': j > 0 ? 'end' : 'start' }, j > 0 ? 'clocks go forward' : 'clocks go back'); }
    const a = i < 60 ? 'start' : i > 300 ? 'end' : 'middle';
    el('text', { x: clamp(i / 364 * W, 24, W - 24), y: y(ys[i]) - r - 14, 'text-anchor': a }, clockIn(at(i), c[3]));
    $('#dayname').textContent = i === today() ? 'Today. Slide through the year' : fmt.format(new Date(Date.UTC(year, 0, 1 + i)));
    day.setAttribute('aria-valuetext', `${fmt.format(new Date(Date.UTC(year, 0, 1 + i)))}, sunset ${clockIn(at(i), c[3])}`);
  }
  function tonight() {
    const c = CITIES[sel.value], n = new Date, s = sunset(...dayIn(n, c[3]), c[1], c[2]), d = Math.round((s - n) / 6e4), a = Math.abs(d), t = [Math.floor(a / 60) && `${Math.floor(a / 60)} h`, `${a % 60} min`].filter(Boolean).join(' ');
    $('#openline').textContent = `${c[0]} opens at ${clockIn(s, c[3])}.`;
    $('#left').textContent = d > 0 ? `The sun goes down in ${t}. Put a can in the fridge.` : `The sun set ${t} ago. You are clear to open one.`;
  }
  sel.onchange = () => { day.value = today(); tonight(); curve(); }; day.oninput = curve;
  day.value = today(); tonight(); setInterval(tonight, 3e4); new ResizeObserver(curve).observe(svg);
}

/* ---------- the conductor ---------- */
await Promise.all([['600 80px "Slowsun Display"', 'slowun'], ['600 40px "Slowsun Body"', 'a'], ['500 40px "Slowsun Arabic"', 'مشروب']].map(([f, t]) => document.fonts.load(f, t))).catch(() => {});
let W3 = null; const root = document.documentElement;
try { const m = await import('./world.js'); W3 = m.makeWorld($('#world')); stills = W3.stills(SKY.map((_, i) => skyAt(i))); paint(); } catch (e) { console.warn(e); root.classList.add('nogl'); }

let vw, vh, asp, phone, sy = scrollY, L = {}, S = {};
const STAGES = ['hero', 'bare', 'hours', 'steep'], pins = Object.fromEntries(STAGES.map(i => [i, $(`#${i} .pin`)]));
let dpr = Math.min(devicePixelRatio || 1, 1.75);
function layout() {
  vw = document.documentElement.clientWidth; vh = innerHeight; phone = vw <= 820; const H = $('#world').clientHeight || vh; asp = vw / H;
  for (const i of [...STAGES, 'inside', 'tonight', 'box']) { const r = $('#' + i).getBoundingClientRect(); S[i] = { t: r.top + scrollY, h: r.height }; }
  W3?.size(vw, H, dpr);
  const pen = document.createElement('canvas').getContext('2d'); pen.font = '600 100px "Slowsun Display"';
  const m = s => pen.measureText(s).width / 100, setWord = (k, l) => W3?.setWord(k, l), half = asp / 2, pad = Math.max(.04 * asp, half - 720 / H);
  if (phone) {
    const em = (asp - .09) / m('slow'), x = -(asp - .09) / 2; L = { hy: .10, canH: .42, canX: 0, canY: -.055, wy: -.215, em, hy2: .238, canH2: .41, canY2: .03, wy2: -.13, fall: .13 };
    const xs = -m('sun') * em / 2; setWord('logo', [['sl~w', x, em * .80, em], ['sun', xs, 0, em]]); L.sun0 = [x + (m('sl') + .244) * em, .10 + em * (.80 + .268), em * .262]; L.wh = em * 1.6;
  } else {
    const canH = .78, gap = canH / 2.77 * 1.06 + .055, avail = asp - pad * 2 - gap, em = Math.min(avail / (m('slow') + m('sun')), .5), tot = em * (m('slow') + m('sun')) + gap, x = -tot / 2, cx = x + em * m('slow') + gap / 2;
    L = { hy: -.07, canH, canX: cx, canY: -.015, wy: -.315, em, hy2: -.07, canH2: canH, canY2: -.015, wy2: -.315, fall: .42 };
    setWord('logo', [['sl~w', x, 0, em], ['sun', cx + gap / 2, 0, em]]); L.sun0 = [x + (m('sl') + .244) * em, L.hy + em * .268, em * .262]; L.wh = em * .8;
  }
  L.wh2 = []; L.cx = []; const dot = s => s === 'Mint' ? 'M\u0131nt' : s; // the moon dots this i
  HOURS.forEach((h, i) => {
    const wide = m(h.name);
    if (phone) { const em = Math.min((asp - .08) / wide, .24); L.at = [-wide * em / 2, em]; setWord(h.id, [[dot(h.name), -wide * em / 2, 0, em]]); L.wh2[i] = em * .8; L.cx[i] = 0; }
    else { const room = asp - pad * 2 - .37, em = Math.min(room / wide, .56), left = i % 2 === 0, x = left ? -half + pad : half - pad - wide * em; L.at = [x, em]; setWord(h.id, [[dot(h.name), x, 0, em]]); L.wh2[i] = em * .8; const edge = left ? x + wide * em : x; L.cx[i] = (left ? 1 : -1) * Math.min(Math.abs(left ? (edge + half - pad) / 2 : (edge - half + pad) / 2) + 0, half - pad - .14); }
  });
  L.moon = [L.at[0] + (m('M') + m('i') / 2) * L.at[1], L.hy2 + .685 * L.at[1], .092 * L.at[1]];
}
const P = i => clamp((sy - S[i].t) / (S[i].h - vh));
const atP = (i, p) => S[i].t + (S[i].h - vh) * p;

/* links land where the story is readable, not at the top of a track */
const LAND = { '#hero': () => 0, '#hours': () => atP('hours', .10), '#steep': () => atP('steep', .32) };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const id = a.hash, y = LAND[id] ? LAND[id]() : S[id.slice(1)].t + (id === '#box' ? 20 : 0); jump(y); const s = $(id); s.tabIndex = -1; s.focus({ preventScroll: true }); });
const jump = y => { scrollTo(0, y); sy = y; };
$('#rise').onclick = () => { if (calm) return jump(0); const from = scrollY, t0 = performance.now(); let stop = false; const off = () => stop = true; addEventListener('wheel', off, { once: true }); addEventListener('touchstart', off, { once: true }); jump(Math.min(from, atP('steep', .1))); const a = scrollY; (function up(n) { const k = clamp((n - t0) / 5200); if (stop) return; scrollTo(0, a * (1 - ease(k))); if (k < 1) requestAnimationFrame(up); })(t0); };

/* pull the sun */
const sunBtn = $('#sun'); let drag = null;
sunBtn.onpointerdown = e => { drag = { y: e.clientY, p: P('hero') }; sunBtn.setPointerCapture(e.pointerId); };
sunBtn.onpointermove = e => { if (!drag) return; const travel = (L.sun0[1] - sunEnd()) * vh; scrollTo(0, atP('hero', clamp(drag.p + (e.clientY - drag.y) / travel * .8, 0, .98))); };
const drop = () => { if (!drag) return; const p = P('hero'), far = Math.abs(p - drag.p); drag = null; if (far > .3) scrollTo({ top: atP('bare', .42), behavior: calm ? 'auto' : 'smooth' }); };
sunBtn.onpointerup = drop; sunBtn.onpointercancel = drop;
sunBtn.onclick = e => { if (e.detail === 0) jump(atP('bare', .42)); };
const sunEnd = () => L.hy + (phone ? -.02 : .03);

/* the dial over the bare can */
let hand = 0, handT = .6; const dial = $('#sky');
dial.oninput = () => { hand = 1; handT = dial.value / 1000 * 4; };

let mx = 0, my = 0, tx = 0, ty = 0; addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { tx = e.clientX / vw * 2 - 1; ty = e.clientY / vh * 2 - 1; } });
const solids = $$('[data-nav]'); let navNow = '', lastUI = '';
const crim = [hex('#ff6a3d'), hex('#a50d2c')];

function pose(time) {
  const h = P('hero'), b = P('bare'), H = P('hours'), s = P('steep'), st = sy < S.bare.t ? 'hero' : sy < S.hours.t ? 'bare' : sy < S.steep.t ? 'hours' : 'steep';
  const u = Math.min(3.999, H * 4), i = Math.floor(u), f = i + (i < 3 ? ease(ramp(u - i, .70, 1)) : 0);
  let t = .62 * ease(h) + .38 * ease(ramp(b, .7, 1)) + f;
  const zoom = ease(ramp(b, 0, .30)) * (1 - ease(ramp(b, .78, 1)));
  const over = hand * zoom; if (b <= .02 || b >= .98) hand = 0; const tt = mix(t, handT, over);
  if (!hand && document.activeElement !== dial) dial.value = tt / 4 * 1000;
  const sky = skyAt(tt), bob = calm ? 0 : 1;

  /* sun: out of the wordmark, behind the can, then its own arc through the evening */
  const e1 = ramp(h, 0, .8), big = phone ? .11 : .165, sx = i => phone ? 0 : L.cx[i] * -.42;
  const arc = [[sx(0), L.hy2 + (phone ? .115 : .37), phone ? .075 : .07], [phone ? 0 : L.cx[1] * .15, L.hy2 + .02, phone ? .15 : .24], [phone ? .02 : L.cx[2] * .45, L.hy2 - .10, phone ? .15 : .22], L.moon];
  const behind = [mix(L.sun0[0], L.canX, ease(e1)), mix(L.sun0[1], sunEnd(), e1), mix(L.sun0[2], big, ease(e1))];
  let sun = behind;
  if (b > 0) { const k = ease(ramp(b, 0, .3)), y = mix(.24, -.62, clamp(tt / 4)), sp = [asp * (phone ? .28 : .10), y + .1, .15], out = ease(ramp(b, .8, 1)); sun = behind.map((v, n) => mix(mix(v, sp[n], k), arc[0][n], out)); }
  if (H > 0 || s > 0) { const k = Math.floor(f), g = f - k, A = arc[k], B = arc[Math.min(3, k + 1)]; sun = A.map((v, n) => mix(v, B[n], g)); if (k === 2 && g > 0) sun = g < .5 ? [A[0], A[1] - g * .5, A[2]] : [B[0], mix(L.hy2 - .12, B[1], ease((g - .5) * 2)), B[2]]; }

  const back = ease(ramp(b, .74, 1)), B2 = H > 0 || s > 0 ? 1 : back;
  let hy = mix(L.hy, L.hy2, B2), word = 'logo', sink = 0;
  const wordOut = ease(ramp(h, .58, 1)); sink = wordOut * L.wh * 1.05;
  hy = mix(hy, -.75, zoom);
  if (b > .5) { word = HOURS[0].id; sink = (1 - ease(ramp(b, .86, 1))) * L.wh2[0] * 1.05; }
  if (H > 0) { const k = Math.round(f), d = Math.abs(f - k) * 2; word = HOURS[k].id; sink = ease(clamp(d * 1.15)) * L.wh2[k] * 1.05; }

  const c = { on: 1, h: mix(L.canH, L.canH2, B2), x: L.canX, y: mix(L.canY, L.canY2, B2), rz: 0, rx: .05, spin: 0, label: 0, wet: 1 }; let wy = mix(L.wy, L.wy2, B2);
  const float = (1 - zoom) * bob;
  if (H <= 0 && b < .5) c.label = 1;
  if (zoom > 0 || b > 0) {
    const z = zoom;
    c.x = mix(mix(L.canX, L.cx[0], back), phone ? .07 : asp * .235, z); c.y = mix(c.y, phone ? .31 : -.05, z); c.h = mix(c.h, phone ? .84 : 1.9, z); c.rz = mix(0, phone ? -.5 : -.42, z); c.rx = mix(.05, .12, z);
    c.spin = ramp(b, .74, 1) * Math.PI * 2 + (z * (b - .5) * .7); if (b > .87) c.label = 0; wy = mix(wy, -1.6, Math.min(1, z * 1.6));
  }
  if (H > 0 || s > 0) { const k = Math.floor(f), g = f - k; c.x = mix(L.cx[k], L.cx[Math.min(3, k + 1)], g); c.spin = g * Math.PI * 2; c.label = g > .5 ? k + 1 : k; }
  c.y += Math.sin(time * 1.05) * .006 * float; c.rz += (Math.sin(time * .8) * .022 + mx * .02) * float; c.rx += my * .035 * float; c.spin += (Math.sin(time * .5) * .06 + mx * .22) * bob;

  /* go under */
  const dive = ease(ramp(s, .0, .16)), lift = dive * 1.35; hy += lift; c.y += lift; wy += lift; sun = [sun[0], sun[1] + lift, sun[2]]; if (dive >= 1) c.on = 0;
  const steep = ramp(s, .17, .80), flood = ease(ramp(s, .92, .99));
  const under = ramp(dive, 0, .25);
  const ui = s > .06 ? hex('#ffeadb') : sky.ink;
  return { st, h, b, H, s, u, i, f, sky, tt, zoom, sun, hy, word, sink, can: c, wy, steep, flood, under, fizz: ramp(s, .74, .9), fall: L.fall, dye: crim, time, ui, glint: b > 0 && zoom > .3 ? .35 : -.45 };
}

function overlay(q) {
  for (const i of STAGES) { const p = pins[i], live = (i === q.st) || (i === 'hours' && q.st === 'bare' && q.b > .99); if (p.classList.contains('live') !== live) p.classList.toggle('live', live); }
  const show = (el, o, y = 0) => { el.style.opacity = o; el.style.visibility = o > .01 ? 'inherit' : 'hidden'; el.style.translate = `0 ${y}px`; };
  if (q.st === 'hero') { show($('#hero .lead'), 1 - ramp(q.h, .25, .5)); const r = q.sun[2] * vh, X = (q.sun[0] / asp + .5) * vw, Y = (.5 - q.sun[1]) * (vw / asp); sunBtn.style.width = sunBtn.style.height = r * 2 + 'px'; sunBtn.style.transform = `translate(${X - r}px,${Y - r}px)`; sunBtn.firstChild.style.opacity = 1 - ramp(q.h, .02, .15); }
  if (q.st === 'bare') { show($('#say'), ramp(q.b, .22, .34) * (1 - ramp(q.b, .74, .82))); $('#skyout').textContent = timeAt(q.tt); }
  if (q.st === 'hours') $$('.hour').forEach((a, k) => { const l = q.u - k, o = (k ? ramp(l, .04, .16) : ramp(l, 0, .08)) * (k < 3 ? 1 - ramp(l, .66, .76) : 1); show(a, l < 0 || l > 1 ? 0 : o, (1 - o) * 18); });
  if (q.st === 'steep') { show($('#soak'), ramp(q.s, .15, .24) * (1 - ramp(q.s, .66, .74))); show($('#hrs'), ramp(q.s, .15, .24) * (1 - ramp(q.s, .74, .80))); $('#hrs b').textContent = Math.round(q.steep * 1.12 * 9 > 9 ? 9 : q.steep * 1.12 * 9); show($('#then'), ramp(q.s, .82, .9)); }
  /* chrome takes the ink of whatever sits beneath it */
  let g = null; for (const s of solids) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) g = s; }
  const key = g ? g.dataset.nav : 'sky'; if (key !== navNow) { navNow = key; $('#nav').classList.toggle('on', !!g); }
  $('#clock').style.opacity = g || q.zoom > .1 || q.s > .1 ? 0 : 1; const links = $('.nav nav'); links.style.opacity = g ? 1 : 1 - ramp(q.zoom, .2, .5); links.style.visibility = !g && q.zoom > .5 ? 'hidden' : 'inherit';
  const ui = g ? g.dataset.ink : css(q.ui), ground = g ? g.dataset.nav : q.s > .06 ? 'rgb(120 12 34)' : css(q.sky.top);
  if (ui + ground !== lastUI) { lastUI = ui + ground; root.style.setProperty('--ui', ui); root.style.setProperty('--ground', ground); }
  $('#clock').textContent = `${timeAt(q.tt)} in Cairo`;
}

let last = 0, slow = 0, frames = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  sy += (scrollY - sy) * (calm ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(scrollY - sy) < .4) sy = scrollY;
  mx += (tx - mx) * Math.min(1, dt * 4); my += (ty - my) * Math.min(1, dt * 4);
  const past = scrollY > S.inside.t + 4; const q = pose(calm ? 0 : now / 1000); overlay(q);
  if (past || !W3) return;
  W3.draw(q);
  /* drop resolution on machines that cannot keep up */
  if (!window.__still) { slow += dt > .026 ? 1 : 0; if (++frames === 60) { if (slow > 36 && dpr > .7) { dpr = Math.max(.7, dpr * .8); W3.size(vw, $('#world').clientHeight, dpr); } frames = slow = 0; } }
}
layout(); let wait, lw = innerWidth; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth !== lw || !phone) { lw = innerWidth; layout(); } }, 80); });
new ResizeObserver(() => { for (const i of ['inside', 'tonight', 'box']) S[i].t = $('#' + i).getBoundingClientRect().top + scrollY; }).observe(document.body);
requestAnimationFrame(tick);
window.slowsun = { jump, atP };
