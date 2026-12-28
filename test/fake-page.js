// A stand-in for the browser, just big enough to load a game page's own script in node: elements that remember what
// was put in them, a canvas nobody can see, and a clock we wind by hand. There's no layout and no real drawing.
// Asking for an id that isn't in the page's HTML gives null, as it would for real.
// (Not a *.test.js file, so the runner doesn't treat it as a test.)
import { readFileSync } from 'node:fs';
import { fakeCtx } from './fake-ctx.js';

class El {
  constructor(tag = 'div', id = '') { Object.assign(this, { tagName: tag.toUpperCase(), id, children: [], dataset: {}, attrs: {}, on: {}, hidden: false, disabled: false, value: '', offsetHeight: 40, offsetWidth: 200, clientWidth: 200, clientHeight: 40, scrollTop: 0, width: 960, height: 620, text: '' }); this.names = new Set(); this.style = { setProperty() {}, removeProperty() {} }; const names = this.names; this.classList = { add: (...c) => c.forEach((k) => names.add(k)), remove: (...c) => c.forEach((k) => names.delete(k)), contains: (c) => names.has(c), toggle: (c, on = !names.has(c)) => { on ? names.add(c) : names.delete(c); return on; } }; }
  get className() { return [...this.names].join(' '); } set className(v) { this.names.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => this.names.add(c)); }
  get textContent() { return this.text + this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); } set textContent(v) { this.children = []; this.text = String(v); }
  get innerHTML() { return this.text; } set innerHTML(v) { this.children = []; this.inside = null; this.text = String(v); }
  get firstChild() { return this.children[0] ?? null; } get lastChild() { return this.children.at(-1) ?? null; } get parentNode() { return this.parent ?? null; } get isConnected() { return true; }
  append(...all) { for (const c of all) { if (c instanceof El) c.parent = this; this.children.push(c); } } appendChild(c) { this.append(c); return c; } prepend(...all) { this.children.unshift(...all); } replaceChildren(...all) { this.text = ''; this.children = []; this.append(...all); } remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); }
  insertBefore(c) { this.append(c); return c; } contains(o) { return o === this || this.children.some((c) => c instanceof El && c.contains(o)); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  addEventListener(type, fn) { (this.on[type] ??= []).push(fn); } removeEventListener(type, fn) { this.on[type] = (this.on[type] ?? []).filter((f) => f !== fn); }
  dispatchEvent(e) { this.fire(e.type, e); return true; }
  /** Something happened to this (a tap, a key). */
  fire(type, more = {}) { const e = { type, target: this, currentTarget: this, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, preventDefault() {}, stopPropagation() {}, ...more }; this[`on${type}`]?.(e); for (const fn of this.on[type] ?? []) fn(e); }
  click() { if (!this.disabled) this.fire('click'); } focus() {} blur() {} setPointerCapture() {} releasePointerCapture() {} scrollIntoView() {} scrollTo() {} animate() { return { finished: Promise.resolve(), cancel() {} }; }
  getBoundingClientRect() { return { left: 0, top: 0, right: this.offsetWidth, bottom: this.offsetHeight, width: this.offsetWidth, height: this.offsetHeight, x: 0, y: 0 }; }
  querySelector(q) { // (a tag, a .class or an #id: in here already, or somewhere in the HTML it was given)
    const m = /([.#]?)([\w-]+)$/.exec(q) ?? [], is = (c) => (m[1] === '.' ? c.names.has(m[2]) : m[1] ? c.id === m[2] : c.tagName === (m[2] ?? '').toUpperCase());
    for (const c of this.children) if (c instanceof El) { if (is(c)) return c; const d = c.querySelector(q); if (d) return d; }
    if (!(m[1] === '.' ? new RegExp(`class="[^"]*\\b${m[2]}\\b`) : m[1] ? new RegExp(`id="${m[2]}"`) : new RegExp(`<${m[2]}\\b`)).test(this.text)) return null;
    this.inside ??= {}; return (this.inside[q] ??= new El(m[1] ? 'div' : m[2]));
  } querySelectorAll() { return []; } closest() { return null; } matches() { return false; }
  getContext() { if (!this.ctx) { this.ctx = fakeCtx(); this.ctx.measureText = (w) => ({ width: String(w).length * 8 }); } return this.ctx; } toDataURL() { return ''; }
}

/** Open a page: { $, frame(ms), store, window }. Do this before you import the page's script. */
export function openPage(html, search = '') {
  const ids = new Set([...readFileSync(new URL(`../${html}`, import.meta.url), 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])), made = {}, store = {}; let next = [], now = 0;
  const $ = (id) => (ids.has(id) ? (made[id] ??= new El('div', id)) : null), body = new El('body'), root = new El('html');
  const doc = new El('document'); Object.assign(doc, { body, documentElement: root, hidden: false, visibilityState: 'visible', activeElement: body, getElementById: $, createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createTextNode: (t) => String(t), createDocumentFragment: () => new El('fragment') });
  const win = new El('window'); Object.assign(win, { innerWidth: 960, innerHeight: 620, devicePixelRatio: 1, document: doc, location: { search, href: `http://localhost/${html}${search}`, origin: 'http://localhost', pathname: `/${html}`, hash: '' }, matchMedia: () => ({ matches: false, addEventListener() {} }), getComputedStyle: () => ({ getPropertyValue: () => '' }), postMessage() {}, history: { replaceState() {}, pushState() {} } }); win.parent = win.top = win.self = win;
  const local = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const put = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  for (const k of ['innerWidth', 'innerHeight', 'devicePixelRatio', 'location', 'matchMedia', 'getComputedStyle', 'history']) put(k, win[k]);
  put('Image', class extends El { constructor() { super('img'); } });
  put('window', win); put('document', doc); put('localStorage', local); win.localStorage = local; put('addEventListener', win.addEventListener.bind(win)); put('requestAnimationFrame', (fn) => next.push(fn)); put('cancelAnimationFrame', () => {}); put('performance', { now: () => now }); put('setTimeout', () => 0); put('clearTimeout', () => {}); put('Path2D', class { moveTo() {} lineTo() {} arc() {} closePath() {} bezierCurveTo() {} quadraticCurveTo() {} ellipse() {} rect() {} addPath() {} roundRect() {} });
  return { $, store, window: win, frame(ms = 16) { now += ms; const go = next; next = []; for (const fn of go) fn(now); } };
}
