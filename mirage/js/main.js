// The show: seven scenes, each acted out, then something to play with. Lines: lines.js. Numbers: facts.js. Look: world.js + sets.js.
import { T, makeStage, Guy, clamp, tex, fit, DISPLAY } from './world.js';
import * as K from './sets.js'; import * as F from './facts.js'; import L from './lines.js'; import { audio } from './audio.js';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), FAST = +Q.get('fast') || 1, { D, name, poss, rec, f2 } = F;
let stage; try { stage = makeStage($('#c')); } catch { $('#no').style.display = 'block'; throw new Error('no 3D'); }
const { scene, cam } = stage, bits = K.bits(scene), V = (x, y, z) => new T.Vector3(x, y, z);
let run = 0, now = 0, ix = -1, busy = false, set = null, guys = [], tick = null, speaking = null, started = false, drag = null, tapWorld = null, last = 0;

/* ---------- acting helpers. Every wait belongs to one run of one scene; leaving the scene stops it. ---------- */
class Gone extends Error {}
const timers = new Set();
const wait = s => new Promise((ok, no) => timers.add({ at: now + s, run, ok, no }));
const sayEl = $('#say'), cap = $('#cap'), toy = $('#toy');
async function say(id, guy, mood) {
  const [who, text, d] = L[id], me = run; hush(); if (mood && guy) guy.mood = mood; audio.voice(id);
  const o = speaking = { guy, id, skip: null }; if (guy) { sayEl.style.width = 'auto'; sayEl.textContent = text; const R = document.createRange(); R.selectNodeContents(sayEl); sayEl.style.width = Math.ceil(R.getBoundingClientRect().width) + 33 + 'px'; place(guy); sayEl.classList.add('on'); cap.textContent = ''; } else { cap.textContent = text; sayEl.classList.remove('on'); }
  await Promise.race([wait(d + .35), new Promise(r => o.skip = r)]); if (me !== run) throw new Gone(); if (speaking === o) hush(); return who;
}
function hush() { audio.hush(); if (speaking?.guy) speaking.guy.talk = 0; speaking = null; sayEl.classList.remove('on'); cap.textContent = ''; }
function place(g) { const p = stage.project(g.headAt()), w = sayEl.offsetWidth, h = sayEl.offsetHeight, x = clamp(p.x - w / 2, 10, innerWidth - w - 10), y = clamp(p.y - h - 6, 72, innerHeight * .62); sayEl.style.transform = `translate(${x}px,${y}px)`; sayEl.style.setProperty('--tip', clamp(p.x - x, 24, w - 24) + 'px'); }
function pop(text, v, col = '#fff') { const p = stage.project(v), e = document.createElement('div'); e.className = 'pop'; e.textContent = text; e.style.color = col; document.body.append(e); const w = e.offsetWidth; e.style.left = clamp(p.x - w / 2, 8, innerWidth - w - 8) + 'px'; e.style.top = p.y - 20 + 'px'; setTimeout(() => e.remove(), 1000); }
const guy = (id, o) => { const g = new Guy(id, o); guys.push(g); scene.add(g.root); return g; };
const use = s => { if (set) { scene.remove(set.g); } set = s; scene.add(s.g); scene.fog = s.g.fog || null; return s; };
const memo = {}, once = (k, f) => memo[k] || (memo[k] = f()); // sets are built once and reused
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };
const confetti = (cols, v = V(0, 5, 1)) => { for (let i = 0; i < 4; i++) bits.burst(V(v.x + (i - 1.5) * 1.4, v.y, v.z), { n: 34, col: cols, sp: 2.2, up: 2.4, life: 3.2, g: 3, s: .11, flat: .25 }); };
const nav = $('#nav'), room = () => { stage.want = innerHeight - (toy.childElementCount ? toy : nav).getBoundingClientRect().top; }; const ui = html => { toy.innerHTML = html; room(); }; const btn = (sel, fn) => { const b = toy.querySelector(sel); if (b) b.onclick = () => { audio.sfx('click'); fn(b); }; return b; };
const CH = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`, LEFT = CH('M15 5l-7 7 7 7'), RIGHT = CH('M9 5l7 7-7 7');
const tween = async (d, f) => { const a = now; for (;;) { const k = clamp((now - a) / d); f(k); if (k >= 1) return; await wait(.001); } };

/* ---------- scenes ---------- */
const S = [
{ // 1. The mirage
  name: 'The Mirage', beat: 'creep', voices: ['n1', 'a1', 'n2', 'n3', 'a2'],
  build() { use(once('desert', K.desert)); const m = this.m = once('mirage', K.mirage), t = this.t = once('truth', K.truth); for (const o of [m, t]) { o.g.position.set(1.5, 0, -4.4); scene.add(o.g); } t.g.visible = false; m.g.visible = true; m.u.w.value = 0; this.a = guy(3).at(-3.4, 3.2, 2.6); this.a.act = 'trudge'; stage.post.heat.value = 1; stage.aim({ at: [.55, 2, -2], w: 7, h: 9, dir: [-.12, .12, 1] }, 0); },
  leave() { scene.remove(this.m.g, this.t.g); stage.post.heat.value = 0; drag = null; },
  tick(dt) { const u = this.m.u; u.t.value = now; this.m.tr.rotation.y = now * .8; stage.post.heat.value = 1 - u.w.value * .8; },
  async play() {
    const a = this.a; const w = a.goto(-.9, .6, .75); a.act = 'trudge'; await say('n1'); await w; a.mood = 'shock'; a.do('shock'); audio.sfx('pop'); a.dir = 2.75; await wait(.7); a.dir = .35; a.do('cheer', 'happy'); audio.sfx('crowd'); await say('a1', a); a.do('strut', 'smug'); await say('n2');
    ui('<h2>Rub The Screen</h2>'); await new Promise((ok, no) => { let k = 0; const me = run; drag = d => { if (me !== run) return no(new Gone()); k = Math.min(1, k + d / 1900); this.m.u.w.value = k; if (Math.random() < .3) { audio.sfx('rub'); buzz(5); bits.burst(V(1.5 + (Math.random() - .5) * 5, Math.random() * 3.4, -3.4), { n: 5, up: 1, sp: 1.6, s: .06 }); } if (k > .22) this.t.g.visible = true; if (k >= 1) { drag = null; ok(); } }; this.auto = () => drag && drag(260); });
    this.m.g.visible = false; ui(''); audio.sfx('sand'); a.dir = 2.75; a.do('idle', 'shock'); stage.aim({ at: [.7, 1.5, -3], w: 5.6, h: 7.4, dir: [-.1, .1, 1] }, 1.6); await say('n3'); a.dir = 1.1; await a.goto(.9, -1.7, 1.6); a.dir = 2.8; a.do('scoop', 'sad'); for (let i = 0; i < 3; i++) { audio.sfx('rub'); bits.burst(a.root.position.clone().add(V(.1, .5, -.4)), { n: 9, up: 1.7, sp: .8 }); await wait(.4); } a.dir = .1; a.do('sad', 'sad'); await say('a2', a); audio.sfx('groan'); a.hat.rotation.z = .35;
  } },
{ // 2. Swap the schedule
  name: 'The Schedule', beat: 'march', voices: ['n4', 'a3', 'n5', 'a4', 'a5'],
  build() { use(once('desert', K.desert)); const b = this.b = once('swapBoard', () => { const o = K.board(5.2, 3.1); o.position.set(0, 3.65, -3.4); return o; }); scene.add(b); this.a = guy(3).at(0, .4); this.who = 3; this.on = 3; this.stack = []; this.show(); stage.aim({ at: [0, 2.55, -1.2], w: 5.9, h: 6.3, dir: [.04, .1, 1] }, 0); },
  leave() { scene.remove(this.b); },
  show(n) { const [w, l] = F.swap(this.who, this.on), good = w >= 8, c = this.who === this.on ? '#ffffff' : good ? '#7dffa8' : w <= 6 ? '#ff8f7a' : '#ffffff'; this.b.set(K.words([[name(this.who), .22, '#ffd34d'], [n ?? rec([w, l]), .5, c], [this.who === this.on ? 'His Real Schedule' : poss(this.on) + ' Schedule', .17, '#ffffff', false]])); return [w, l]; },
  async play() {
    const a = this.a; a.do('strut', 'smug'); const six = [6, 10, 9, 7, 2, 6].map((id, i) => { const g = guy(id).at((i % 3 - 1) * 1.45 + (i > 2 ? .4 : 0), -1 - Math.floor(i / 3) * 1.1, i % 2 ? .6 : -.5); g.do('fall', 'dead'); g.root.visible = false; return g; });
    const s = say('n4'); await wait(1.4); for (const g of six) { g.root.visible = true; g.root.position.y = 0; audio.sfx('thud'); stage.shake = .4; bits.burst(g.root.position.clone(), { n: 10, up: 1.4 }); await wait(.42); } await s; a.do('shrug', 'smug'); await say('a3', a); a.do('idle', 'normal'); await say('n5');
    for (const g of six) g.root.visible = false; bits.burst(V(0, .5, -1.5), { n: 40, sp: 3 }); this.toy();
  },
  toy() {
    ui(`<h2>Swap The Schedule</h2><div class="row"><button class="sq" id="w0" aria-label="Previous Team">${LEFT}</button><div class="pick" id="wn"></div><button class="sq" id="w1" aria-label="Next Team">${RIGHT}</button></div><div class="row"><button class="sq" id="s0" aria-label="Previous Schedule">${LEFT}</button><div class="pick" id="sn"></div><button class="sq" id="s1" aria-label="Next Schedule">${RIGHT}</button></div>`);
    const order = [12, 4, 11, 1, 10, 6, 5, 9, 2, 7, 8, 3], teams = [3, 4, 7, 1, 11, 8, 10, 5, 2, 9, 6, 12]; const text = () => { $('#wn').textContent = name(this.who); $('#sn').textContent = this.who === this.on ? 'His Real Schedule' : 'On ' + poss(this.on) + ' Schedule'; }; text(); let spoke = {}, spin = 0;
    const flip = async () => { text(); const me = run, k = ++spin; audio.sfx('flap'); for (let i = 0; i < 5; i++) { const w = Math.floor(Math.random() * 15); this.show(`${w}-${14 - w}`); await wait(.06); if (k !== spin || me !== run) return; } const [w] = this.show(), a = this.a, real = F.swap(this.who)[0]; hush();
      if (this.who === this.on) { a.do('idle', 'normal'); return; } if (w <= 5) { a.do(w <= 3 ? 'fall' : 'sad', w <= 3 ? 'dead' : 'sad'); audio.sfx(w <= 3 ? 'thud' : 'groan'); if (w <= 3) { stage.shake = .5; buzz(60); } if (this.who === 3 && !spoke.b) { spoke.b = 1; await say('a4', a); } } else if (w >= 9) { a.do('cheer', 'happy'); audio.sfx('crowd'); if (w >= 11) confetti(['#ffd34d', '#ffffff', a.L.a]); if (this.who === 3 && !spoke.g) { spoke.g = 1; await say('a5', a); } } else a.do(w > real ? 'strut' : 'shrug', w > real ? 'smug' : 'normal'); };
    const go = f => f().catch(e => { if (!(e instanceof Gone)) throw e; }), sch = d => { this.on = order[(order.indexOf(this.on) + d + 12) % 12]; go(flip); }, tm = d => { const i = (teams.indexOf(this.who) + d + 12) % 12; scene.remove(this.a.root); guys = guys.filter(g => g !== this.a); this.who = this.on = teams[i]; this.a = guy(this.who).at(0, .4); bits.burst(V(0, 1, .4), { n: 26 }); go(flip); };
    btn('#s0', () => sch(-1)); btn('#s1', () => sch(1)); btn('#w0', () => tm(-1)); btn('#w1', () => tm(1));
  } },
{ // 3. Graveyard
  name: 'The Graveyard', beat: 'creep', voices: ['n6', 'b1', 'b2'],
  build() { const s = use(once('yard', () => K.graveyard([1, 11, 8, 7, 5, 10, 2, 9, 6, 12].map(id => ({ id, name: name(id) }))))); this.s = s; this.b = guy(1, { ghost: true }).at(1.05, 1.15, -.15); this.b.root.position.y = -3; this.b.act = 'float'; stage.aim({ at: [.15, 1.8, -1], w: 4.9, h: 6.8, dir: [.1, .13, 1] }, 0); },
  leave() { tapWorld = null; },
  async play() {
    const b = this.b, up = y0 => tween(1, k => { b.root.position.y = -3 + (y0 + 3) * (1 - Math.pow(1 - k, 3)); }); await say('n6'); audio.sfx('boom'); stage.shake = .7; bits.burst(V(1, .2, 1), { n: 40, col: ['#6b5a94', '#9d86d8'], up: 3 }); await up(0); b.do('rage', 'angry'); await say('b1', b); b.do('float', 'sad'); await wait(.4); b.do('point', 'smug'); const s = say('b2', b); for (let i = 0; i < 6; i++) { await wait(.55); audio.sfx('boom'); bits.burst(V((Math.random() - .5) * 5, 4 + Math.random() * 1.6, -3), { n: 34, sp: 4, up: 1.4, g: 3, col: ['#ffd34d', '#b79bff', '#ffffff', '#ff8f7a'], life: 1.2, s: .1 }); } await s; b.do('float', 'normal');
    b.goto(2.15, 1.7, 1.2).then(() => { b.do('float', 'normal'); b.dir = -.3; }); b.act = 'float'; stage.aim({ at: [0, .9, -3.6], w: 7.4, h: 9.6, dir: [0, .72, 1] }, 1.6); const tell = id => { const [x, y] = F.GRAVES[id]; ui(`<h2>${name(id)}</h2><p><b>${x}<br>${y}</b></p>`); }; ui('<h2>Tap A Grave</h2>');
    const ray = new T.Raycaster(); tapWorld = (x, y) => { cam.updateMatrixWorld(); ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); const h = ray.intersectObjects(this.s.graves, true)[0]; if (!h) return; let o = h.object; while (!o.userData.id) o = o.parent; this.tell(o.userData.id); }; this.tell = id => { const o = this.s.graves.find(g => g.userData.id === id); audio.sfx('wood'); buzz(15); bits.burst(o.position.clone().add(V(0, .3, 1)), { n: 16, col: ['#6b5a94', '#9d86d8'] }); tell(id); const me = run, a = now; const j = o.rotation.z; tween(.5, k => { o.position.y = Math.sin(k * Math.PI) * .25; o.rotation.z = j + Math.sin(k * 18) * .07 * (1 - k); }).catch(() => {}); this.rise(id, o); };
  },
  rise(id, o) { if (id === 1) return this.b.do('rage', 'angry'); const old = this.up; if (old) { scene.remove(old.root); guys = guys.filter(g => g !== old); } const g = this.up = guy(id, { ghost: true }); g.at(o.position.x, o.position.z + .55, 0); g.act = 'float'; g.mood = 'sad'; tween(.7, k => { g.root.position.y = -2.4 + 2.4 * k + Math.sin(k * 3.14) * .5; }).catch(() => {}); } },
{ // 4. Othman
  name: 'The 0.80', beat: 'march', voices: ['n7', 'o1', 'o2', 'o3', 'o4'],
  build() { use(once('gate', K.gate)); this.o = guy(7).at(-3.1, .4, 1.1); this.n = 0; stage.aim({ at: [.35, 1.5, 0], w: 8.3, h: 7.4, dir: [-.08, .16, 1] }, 0); },
  async play() {
    const o = this.o; o.do('fold', 'normal'); await say('n7'); o.dir = 1.57; o.do('point', 'smug'); await say('o1', o); this.ask();
  },
  ask() { ui(`<button class="go" id="j">${this.n ? 'Jump Again' : 'Make Othman Jump'}</button>`); btn('#j', () => { ui(''); this.jump().catch(e => { if (!(e instanceof Gone)) throw e; }); }); },
  async jump() {
    const o = this.o, n = ++this.n, P = o.root.position; await o.goto(-3.6, .4, 3); o.dir = 1.57; o.do('windup', 'angry'); await wait(.5); await o.goto(-1.55, .4, 5.4); o.do('leap', 'shock'); o.dir = 1.57; audio.sfx('boing'); buzz(20); // lands 0.80 short, every time
    await tween(.62, k => { P.x = -1.55 + 2.15 * k; P.y = Math.sin(k * Math.PI * .62) * 1.7; }); const y = P.y; o.do('shock', 'shock'); o.dir = .3; pop('0.80 Short', V(P.x + .4, P.y + 2.3, .4), '#ffd34d'); await wait(.75); audio.sfx('fall'); await tween(.8, k => { P.y = y - 14 * k * k; }); audio.sfx('thud'); stage.shake = .6; buzz(80); bits.burst(V(P.x, -2.4, 1.5), { n: 30, up: 4 }); await wait(.5);
    P.y = 5; P.x = -3.1; o.dir = .6; await tween(.4, k => { P.y = 5 * (1 - k * k); }); audio.sfx('thud'); bits.burst(V(-3.1, .1, .6), { n: 14 }); o.do(n === 2 ? 'rage' : 'shrug', n === 2 ? 'angry' : 'normal'); await say(n % 3 === 1 ? 'o2' : n % 3 === 2 ? 'o3' : 'o4', o); if (n === 3) { o.do('strut', 'smug'); confetti(['#ff7a2f', '#ffffff', '#1d2b53'], V(-2.6, 5, 1)); audio.sfx('crowd'); } else o.do('idle', 'normal'); this.ask();
  } },
{ // 5. The semifinals
  name: 'The Semifinals', beat: 'fight', voices: ['n8', 'k1', 'a6', 'n9', 'k2', 'n10', 'l1'],
  build() { this.s = use(once('day', () => K.stadium({ night: false }))); const b = this.b = once('semiBoard', () => { const o = K.board(6, 2.3, { posts: 3.4 }); o.position.set(0, 5.35, -4.2); return o; }); scene.add(b); this.l = guy(3).at(-2.1, 0, .5); this.r = guy(11).at(2.1, 0, -.5); this.ball = K.football(); this.ball.visible = false; scene.add(this.ball); this.score(3, 11, 0, 0); stage.aim({ at: [0, 3, -1], w: 6.7, h: 7.6, dir: [0, .1, 1] }, 0); },
  leave() { scene.remove(this.b, this.ball); },
  score(l, r, a, b) { this.b.set((x, w, h) => { x.fillStyle = '#12131c'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; [[l, a, .26, a >= b], [r, b, .74, b >= a]].forEach(([id, v, k, up]) => { x.fillStyle = '#ffd34d'; fit(x, name(id), DISPLAY, w * .44, h * .27); x.fillText(name(id), w * k, h * .25); x.fillStyle = up ? '#ffffff' : '#ff9d8a'; fit(x, f2(v), DISPLAY, w * .45, h * .42); x.fillText(f2(v), w * k, h * .65); }); x.fillStyle = '#ffffff'; x.fillRect(w / 2 - 2, h * .15, 4, h * .7); }); },
  async hurl(from, to, label, pts, sp) {
    from.do('throw', 'angry'); from.t0 = 0; await wait(.24 * sp); const B = this.ball, a = from.root.position.clone().add(V(0, 1.7, .1)), b = to.root.position.clone().add(V(0, 1.6, .1)); B.visible = true; audio.sfx('whoosh'); pop(label, V(a.x * .62, 2.95, .4), '#ffffff'); const big = pts >= 20;
    await tween(.3 * sp, k => { B.position.lerpVectors(a, b, k); B.position.y += Math.sin(k * Math.PI) * .6; B.lookAt(b); B.rotation.z = now * 20; }); B.visible = false; to.kick = clamp(pts / 22, .1, 1.3); audio.sfx(pts < 6 ? 'pop' : 'thud'); if (big) { stage.shake = .6; buzz(35); } bits.burst(b, { n: Math.round(4 + pts), col: [from.L.a, '#ffffff', from.L.b], up: 2, sp: 1 + pts / 9, s: .09 }); to.mood = pts > 14 ? 'shock' : 'angry';
  },
  async fight(l, r) {
    const A = D.semis[l].starters, Z = D.semis[r].starters; let a = 0, b = 0; this.s.hype = .7;
    for (let i = 0; i < 10; i++) { const sp = i > 7 ? 1.15 : .8; await this.hurl(this.l, this.r, `${A[i][0]} ${A[i][1].toFixed(1)}`, A[i][1], sp); a += A[i][1]; this.score(l, r, a, b); await this.hurl(this.r, this.l, `${Z[i][0]} ${Z[i][1].toFixed(1)}`, Z[i][1], sp); b += Z[i][1]; this.score(l, r, a, b); }
    this.score(l, r, D.semis[l].total, D.semis[r].total); await wait(.3); this.r.do('fall', 'dead'); audio.sfx('boom'); stage.shake = .8; await wait(.5); audio.sfx('crowd'); confetti([this.l.L.a, this.l.L.b, '#ffffff'], V(-2, 5.5, 0)); this.s.hype = 1;
  },
  async swapIn(l, r, inn, out) { // what if the bench guy had played
    const x = F.benchFix(r, inn, out), W = D.semis[l].total; ui(''); this.r.do('idle', 'normal'); await wait(.3); pop(`${out} Out, ${inn} In`, V(0, 3.3, 0), '#ffd34d'); await wait(.9); await this.hurl(this.r, this.l, `${inn} ${x.inn[1].toFixed(1)}`, x.inn[1], 1); await tween(.8, k => this.score(l, r, W, D.semis[r].total + (x.total - D.semis[r].total) * k)); this.l.do('fall', 'dead'); this.r.do('cheer', 'happy'); audio.sfx('crowd'); confetti([this.r.L.a, this.r.L.b, '#ffffff'], V(2, 5.5, 0)); await wait(2.4); this.score(l, r, W, D.semis[r].total); this.l.do('strut', 'smug'); this.r.do('sad', 'sad'); audio.sfx('groan');
  },
  async play() {
    const { l, r } = this; l.do('idle', 'normal'); await say('n8'); r.do('fold', 'smug'); await say('k1', r); await this.fight(3, 11); l.do('shock', 'shock'); await say('a6', l); l.do('cheer', 'happy'); await say('n9'); r.do('sad', 'sad'); await say('k2', r); this.menu(1);
  },
  menu(n) { const g = f => () => f().catch(e => { if (!(e instanceof Gone)) throw e; });
    ui(n === 1 ? '<div class="row"><button id="fix">Play Justice Hill</button><button class="go" id="two">Ahsen vs Ali</button></div>' : '<button id="fix">Play Croskey-Merritt</button>'); this.two = g(() => this.second()); btn('#two', this.two);
    btn('#fix', g(async () => { n === 1 ? await this.swapIn(3, 11, 'Hill', 'Williams') : await this.swapIn(4, 8, 'Croskey-Merritt', 'Tuten'); this.menu(n); })); },
  async second() { ui(''); hush(); for (const g of [this.l, this.r]) { scene.remove(g.root); guys = guys.filter(x => x !== g); } bits.burst(V(-2.1, 1, 0), { n: 20, col: ['#ffffff'] }); bits.burst(V(2.1, 1, 0), { n: 20, col: ['#ffffff'] }); this.l = guy(4).at(-2.1, 0, .5); this.r = guy(8).at(2.1, 0, -.5); this.s.hype = .3; this.score(4, 8, 0, 0); await wait(.6); await this.fight(4, 8); this.l.do('cheer', 'happy'); await say('n10'); this.r.do('sad', 'sad'); await say('l1', this.r); this.menu(2); } },
{ // 6. The final
  name: 'The Final', beat: 'fight', voices: ['n11', 'h1', 'a7', 'h2', 'a8', 'n12', 'w4', 'w3'],
  build() { this.s = use(once('night', () => K.stadium({ night: true }))); const b = this.b = once('finalBoard', () => { const o = K.board(6, 2.6, { posts: 3.4 }); o.position.set(0, 5.45, -4.4); return o; }); scene.add(b); const tr = this.tr = once('cup', () => { const g = new T.Group(), c = K.trophy(); c.position.y = .7; c.scale.setScalar(1.25); const p = new T.Mesh(new T.CylinderGeometry(.5, .6, .7, 24), new T.MeshStandardMaterial({ color: '#1b1230', roughness: .4 })); p.position.y = .35; p.castShadow = true; g.add(p, c); g.c = c; return g; }); tr.position.set(0, 0, -.6); scene.add(tr);
    this.h = guy(4).at(-6, -.2, 1.2); this.a = guy(3).at(6, -.2, -1.2); this.tally = [0, 0]; this.live = null; this.asked = 0; this.pre(); stage.aim({ at: [0, 3.1, -1], w: 6.3, h: 7.6, dir: [0, .08, 1] }, 0); this.poll(true); },
  leave() { scene.remove(this.b, this.tr); this.s.hype = .25; },
  tick() { this.tr.c.rotation.y = now * .9; if (this.live?.state === 'pre' && !this.playing && now - (this.cd || 0) > 1) { this.cd = now; this.pre(); } if (now - this.asked > 60) this.poll(); },
  pre() { let ms = F.KICKOFF - Date.now(); if (ms < 0) { this.b.set(K.words([['The Final', .4, '#ffffff'], ['Week 17', .3, '#ffd34d']])); return; } const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60, z = n => String(n).padStart(2, '0'); this.b.set(K.words([['Kickoff In', .22, '#ffd34d'], [`${d ? d + 'd ' : ''}${z(h)}:${z(m)}:${z(s)}`, .42, '#ffffff'], [new Date(F.KICKOFF).toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' }), .2, '#ffffff', false]])); },
  async poll(first) { this.asked = now; const me = run; const r = Q.get('final') ? JSON.parse(Q.get('final')) : await F.readFinal(); if (me !== run || !r) return; const old = this.live; this.live = r; if (r.state !== 'pre' && !this.playing) this.duel('Ahsen', f2(r.a), 'Abouk', f2(r.b), r.state === 'live' ? 'Live, Week 17' : 'Final'); if (!first && this.ready && old && old.state !== r.state) this.menu(); if (!first && old && r.state === 'live' && (r.a !== old.a || r.b !== old.b)) { audio.sfx('crowd'); const up = r.a - old.a > r.b - old.b ? this.h : this.a; up.do('cheer', 'happy'); } if (this.ready) this.mood(); },
  duel(n1, s1, n2, s2, foot) { this.b.set((x, w, h) => { x.fillStyle = '#12131c'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const A = parseFloat(s1), B = parseFloat(s2); [[n1, s1, .26, A >= B], [n2, s2, .74, B >= A]].forEach(([n, s, k, up]) => { x.fillStyle = '#ffd34d'; fit(x, n, DISPLAY, w * .44, h * .21); x.fillText(n, w * k, h * .19); x.fillStyle = up ? '#ffffff' : '#ff9d8a'; fit(x, s, DISPLAY, w * .45, h * .36); x.fillText(s, w * k, h * .5); }); x.fillStyle = '#ffffff'; fit(x, foot, 'Roboto', w * .92, h * .15); x.font = '700 ' + x.font; x.fillText(foot, w / 2, h * .84); }); },
  mood() { const r = this.live; if (!r || r.state !== 'live') return; const h = r.a >= r.b; this.h.do(h ? 'strut' : 'rage', h ? 'smug' : 'angry'); this.a.do(h ? 'rage' : 'strut', h ? 'angry' : 'smug'); },
  async play() {
    const { h, a, s } = this; s.hype = .7; audio.sfx('crowd'); const n = say('n11'); await Promise.all([h.goto(-1.75, -.2, 1.5), a.goto(1.75, -.2, 1.5)]); await n; h.dir = 1; a.dir = -1; h.do('point', 'angry'); await say('h1', h); h.do('fold', 'smug'); a.do('shrug', 'normal'); await say('a7', a); a.do('fold', 'smug'); h.do('point', 'smug'); await say('h2', h); h.do('fold', 'angry'); a.do('strut', 'smug'); await say('a8', a); a.do('fold', 'smug'); a.dir = -.4; h.dir = .4;
    if (this.live?.state !== 'done') await say('n12'); this.ready = true; this.menu(); this.mood();
  },
  menu() { const st = this.live?.state; if (st === 'done') { this.crown(this.live.winner).catch(() => {}); return; }
    if (st === 'live') ui('<h2>This Is The Real Score</h2><p><b>It updates by itself every minute.</b></p>'); else { ui('<button class="go" id="sim">Play The Final</button>'); btn('#sim', () => this.sim().catch(e => { if (!(e instanceof Gone)) throw e; })); } },
  async sim() {
    this.playing = true; ui(''); const { h, a, s } = this, g = F.playFinal(); s.hype = 1; h.dir = 1.2; a.dir = -1.2; h.do('windup', 'angry'); a.do('windup', 'angry'); audio.sfx('crowd'); await tween(1.7, k => { const e = 1 - Math.pow(1 - k, 2); this.duel('Ahsen', f2(g.a * e), 'Abouk', f2(g.b * e), `Ahsen From Week ${g.aw} vs Abouk From Week ${g.bw}`); }); const w = g.a > g.b ? h : a, l = w === h ? a : h; this.tally[w === h ? 0 : 1]++; w.do('cheer', 'happy'); l.do('fall', 'dead'); audio.sfx('boom'); stage.shake = .6; buzz(50); confetti([w.L.a, w.L.b, '#ffffff'], V(w.root.position.x, 5.5, 0)); await wait(1.6); l.do('sad', 'sad');
    ui(`<div class="stats" style="grid-template-columns:1fr 1fr"><div><b>${this.tally[0]}</b>Ahsen Wins</div><div><b>${this.tally[1]}</b>Abouk Wins</div></div><p><b>Each side gets one of its real scores from this season. Try all 256 and Ahsen wins ${Math.round(F.ahsenOdds() * 256)}.</b></p><button class="go" id="sim">Play It Again</button>`); btn('#sim', () => this.sim().catch(e => { if (!(e instanceof Gone)) throw e; })); await wait(6); this.playing = false;
  },
  async crown(id) { const w = id === 4 ? this.h : this.a, l = id === 4 ? this.a : this.h; this.s.hype = 1; ui(`<h2>${name(id)} Is The Champion</h2>`); w.goto(0, .9, 2); l.do('sad', 'sad'); await wait(1); w.dir = 0; w.do('cheer', 'happy'); audio.sfx('crowd'); this.tr.position.set(0, 0, -.6); confetti([w.L.a, w.L.b, '#ffd34d', '#ffffff']); await say(id === 4 ? 'w4' : 'w3'); for (;;) { confetti([w.L.a, w.L.b, '#ffd34d', '#ffffff']); await wait(3.5); } } },
{ // 7. Cards
  name: 'The Cards', beat: 'march', voices: ['n15'],
  build() { this.s = use(once('night', () => K.stadium({ night: true }))); this.order = [4, 3, 7, 1, 11, 8, 5, 10, 2, 9, 6, 12]; this.i = Math.max(0, this.order.indexOf(+Q.get('team'))); this.b = once('cardBoard', () => { const o = K.board(4.6, 1.5, { posts: 3 }); o.position.set(0, 3.95, -2.4); return o; }); scene.add(this.b); this.show(0); stage.aim({ at: [0, 2.35, -.5], w: 4.7, h: 5.4, dir: [0, .06, 1] }, 0); },
  leave() { scene.remove(this.b); drag = null; },
  show(d) { const id = this.order[this.i], old = this.g; if (old) { scene.remove(old.root); guys = guys.filter(g => g !== old); } const g = this.g = guy(id).at(0, .3, d * 1.4); g.dir = 0; const lk = F.luck(id), moods = { 4: ['strut', 'smug'], 3: ['strut', 'happy'], 7: ['rage', 'angry'], 1: ['sad', 'sad'], 11: ['shock', 'shock'], 8: ['cheer', 'happy'], 5: ['shrug', 'normal'], 10: ['rage', 'angry'], 2: ['cheer', 'happy'], 9: ['sad', 'sad'], 6: ['strut', 'smug'], 12: ['shrug', 'dead'] }[id]; g.do(...moods); if (d) { bits.burst(V(0, .3, .3), { n: 26, col: [g.L.a, g.L.b, '#ffffff'], up: 3 }); audio.sfx('pop'); } this.b.set(K.words([[name(id), .5, '#ffd34d'], [F.TITLES[id], .38, '#ffffff']]));
    ui(`<p><b>${F.LINES[id]}</b></p><div class="stats"><div><b>${rec(F.swap(id))}</b>Record</div><div><b>${rec(F.allPlay(id))}</b>vs Everybody</div><div><b>${(lk > 0 ? '+' : '') + lk.toFixed(1)}</b>Lucky Wins</div></div><div class="row"><button class="sq" id="p" aria-label="Previous Team">${LEFT}</button><button class="go" id="sh">Share ${name(id)}</button><button class="sq" id="n" aria-label="Next Team">${RIGHT}</button></div>`); btn('#p', () => this.move(-1)); btn('#n', () => this.move(1)); btn('#sh', b => this.share(id, b)); },
  move(d) { this.i = (this.i + d + 12) % 12; this.show(d); },
  async play() { let x = 0; drag = (d, dx) => { x += dx; if (Math.abs(x) > 70) { const s = x < 0 ? 1 : -1; x = -1e9; this.move(s); } }; drag.end = () => { x = 0; }; await say('n15'); },
  async image(id) { // a 1080 x 1350 card with this character on it
    const w = 1080, h = 1350, L0 = this.g.L, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); await document.fonts.load(`40px ${DISPLAY}`); const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1b1230'); bg.addColorStop(.62, L0.b === '#f7f3ea' || L0.b === '#f2efe6' ? '#c2542d' : L0.b); bg.addColorStop(1, '#120b22'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, 560); x.fillStyle = 'rgba(255,211,77,.16)'; for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.beginPath(); x.moveTo(0, 0); x.lineTo(1100, -90); x.lineTo(1100, 90); x.fill(); } x.restore();
    const r2 = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r2.setSize(900, 900, false); r2.toneMapping = T.ACESFilmicToneMapping; const s2 = new T.Scene(), g = new Guy(id), k = new T.PerspectiveCamera(26, 1, .1, 50); s2.add(new T.HemisphereLight('#dfe6ff', '#8a5a3a', 1.6), g.root); const dl = new T.DirectionalLight('#fff', 3.2); dl.position.set(-3, 5, 6); s2.add(dl); g.do(this.g.act, this.g.mood); g.at(0, 0, -.25); g.t = 2.2; for (let i = 0; i < 60; i++) g.update(.03); k.position.set(0, 1.9, 8.3); k.lookAt(0, 1.72, 0); r2.render(s2, k); x.drawImage(r2.domElement, 70, 200, 940, 940); r2.dispose(); r2.forceContextLoss();
    x.textAlign = 'center'; x.fillStyle = '#ffd34d'; fit(x, name(id), DISPLAY, 960, 150); x.fillText(name(id), w / 2, 165); x.fillStyle = '#fff'; fit(x, F.TITLES[id], DISPLAY, 960, 74); x.fillText(F.TITLES[id], w / 2, 262);
    const lk = F.luck(id), st = [[rec(F.swap(id)), 'Record'], [rec(F.allPlay(id)), 'vs Everybody'], [(lk > 0 ? '+' : '') + lk.toFixed(1), 'Lucky Wins']]; st.forEach(([a, b], i) => { const X = 60 + i * 330; x.fillStyle = 'rgba(18,11,34,.88)'; x.beginPath(); x.roundRect(X, 1080, 300, 140, 28); x.fill(); x.fillStyle = '#fff'; fit(x, a, DISPLAY, 270, 62); x.fillText(a, X + 150, 1150); x.font = '700 32px Roboto'; x.fillText(b, X + 150, 1198); }); x.font = '700 34px Roboto'; x.fillText('Mirage: A Pgh Muslim Bros Story', w / 2, 1292); return c; },
  async share(id, b) { const t = b.textContent; b.textContent = 'Making It'; const url = location.origin + location.pathname + '?team=' + id; try { const c = await this.image(id), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)), file = new File([blob], `${name(id).toLowerCase().replace(' ', '-')}-card.jpg`, { type: 'image/jpeg' }); const d = { files: [file], text: `${name(id)}: ${F.TITLES[id]} ${url}` }; if (navigator.canShare?.(d)) await navigator.share(d); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } } catch (e) { if (e.name !== 'AbortError') console.error(e); } b.textContent = t; } },
];

/* ---------- moving between scenes ---------- */
$('#dots').innerHTML = S.map(() => '<i></i>').join('');
function clear() { run++; for (const t of [...timers]) { timers.delete(t); t.no(new Gone()); } hush(); ui(''); drag = tapWorld = null; for (const g of guys) scene.remove(g.root); guys = []; }
function put(i) { if (ix >= 0) S[ix].leave?.(); clear(); ix = i; const s = S[i]; for (const k of ['up', 'g']) delete s[k]; s.ready = s.playing = false; s.build(); audio.beat = s.beat; s.voices.forEach(v => audio.load(v)); if (S[i + 1]) S[i + 1].voices.slice(0, 2).forEach(v => audio.load(v)); [...$('#dots').children].forEach((d, k) => d.classList.toggle('on', k <= i)); const n = $('#next'); n.textContent = i === S.length - 1 ? 'Watch It Again' : 'Next: ' + S[i + 1].name; $('#back').style.display = i ? '' : 'none'; }
const play = () => S[ix].play().catch(e => { if (!(e instanceof Gone)) throw e; });
async function go(i) {
  if (busy) return; busy = true; const w = stage.post.wipe; audio.hush(); audio.sfx('sand'); const slide = (a, b) => new Promise(ok => { const t0 = performance.now(), d = 420 / FAST, f = () => { const k = clamp((performance.now() - t0) / d); w.value = a + (b - a) * k; k < 1 ? requestAnimationFrame(f) : ok(); }; f(); }); await slide(0, 1); put(i); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await slide(1, 0); busy = false; play();
}
$('#next').onclick = () => { if (!started) { started = true; audio.start(); $('#title').classList.add('off'); $('#top').classList.remove('off'); go(Q.has('team') ? 6 : 0); return; } audio.start(); go((ix + 1) % S.length); };
$('#back').style.cssText = 'background:rgba(27,18,48,.82);color:#fff'; $('#back').onclick = () => { if (ix > 0) go(ix - 1); };
const ICON = on => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${on ? '<path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`;
const snd = $('#snd'), paint = () => { snd.innerHTML = ICON(!audio.muted); snd.setAttribute('aria-label', audio.muted ? 'Turn Sound On' : 'Turn Sound Off'); }; snd.onclick = () => { audio.start(); audio.mute(!audio.muted); paint(); }; paint();
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); last = 0; });
const c = $('#c'); let P = null; c.onpointerdown = e => { P = { x: e.clientX, y: e.clientY, m: 0 }; c.setPointerCapture?.(e.pointerId); }; c.onpointermove = e => { if (!P) return; const dx = e.clientX - P.x, dy = e.clientY - P.y, d = Math.hypot(dx, dy); P.x = e.clientX; P.y = e.clientY; P.m += d; drag && drag(d, dx); };
c.onpointerup = c.onpointercancel = e => { if (P && P.m < 12 && e.type === 'pointerup') { if (tapWorld) tapWorld(e.clientX, e.clientY); else if (speaking) speaking.skip?.(); } drag?.end?.(); P = null; };
addEventListener('keydown', e => { if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return; if (e.key === 'ArrowRight' || e.key === ' ') $('#next').click(); if (e.key === 'ArrowLeft') $('#back').click(); });
addEventListener('resize', () => { stage.resize(); room(); });

/* ---------- the clock ---------- */
let slow = 0, seen = 0;
function frame(ms) {
  requestAnimationFrame(frame); const raw = last ? (ms - last) / 1000 : .016; last = ms; const dt = Math.min(.05, raw) * FAST; now += dt; // slow phone: draw fewer pixels
  if (started && !Q.has('hq')) { slow = slow * .95 + raw * .05; if (++seen > 90 && slow > .03 && stage.dpr > 1) { stage.dpr = Math.max(1, stage.dpr - .5); stage.resize(); seen = 0; } }
  for (const t of [...timers]) if (t.run !== run) { timers.delete(t); t.no(new Gone()); } else if (now >= t.at) { timers.delete(t); t.ok(); }
  if (speaking?.guy) { speaking.guy.talk = audio.on && !audio.muted ? audio.level() : .35 + .35 * Math.sin(now * 17); place(speaking.guy); }
  for (const g of guys) g.update(dt); set?.tick?.(now, dt); if (ix >= 0) S[ix].tick?.(dt); bits.tick(dt); stage.render(dt, now);
}
await Promise.all([document.fonts.load(`40px ${DISPLAY}`), document.fonts.load('700 20px Roboto')]);
stage.resize(); room(); $('#top').classList.add('off'); S[0].build(); ix = 0; stage.aim({ at: [.9, 2.9, -3], w: 7.6, h: 11.5, dir: [-.1, .1, 1] }, 0); $('#back').style.display = 'none'; $('#next').textContent = Q.has('team') ? `See ${poss(+Q.get('team') || 3)} Card` : 'Start'; requestAnimationFrame(frame);
window.__m = { S, go, F, stage, guys: () => guys, get ix() { return ix; }, get busy() { return busy; }, get now() { return now; } };
