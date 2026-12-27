// Test the actual inline portfolio script with synthetic browser/media events.
// No browser, network, videos or external dependencies needed.
// Run: node --test tests/preview-motion.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const source = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];

function fixture({ reduced = false, observer = true } = {}) {
  const element = props => ({
    listeners: {}, ...props,
    addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); },
    emit(name, e = {}) { for (const fn of this.listeners[name] || []) fn(e); }
  });
  const media = () => element({
    dataset: {}, playing: false,
    play() { this.playing = true; return Promise.resolve(); },
    pause() { this.playing = false; },
    removeAttribute(name) { delete this[name]; },
    load() {}
  });
  const loops = [media(), media()];
  const film = media();
  const box = element({
    open: false, querySelector: () => film,
    setAttribute() {}, showModal() { this.open = true; },
    close() { this.open = false; this.emit('close'); }
  });
  const button = element({ hidden: true, textContent: 'Pause film previews' });
  const hero = element({ dataset: {} });
  const anchor = element({ href: 'https://fixture.invalid/film.mp4', dataset: { film: 'Fixture' } });
  const preference = element({ matches: reduced });
  const document = element({
    hidden: false,
    querySelector: () => hero,
    getElementById: id => ({ cinema: box, 'preview-motion': button }[id]),
    querySelectorAll: s => ({ '.strip a': [], '.screen': [anchor], '.screen video': loops }[s])
  });
  let callback;
  class IntersectionObserver {
    constructor(fn) { callback = fn; }
    observe() {}
  }
  const context = { document, matchMedia: () => preference, window: observer ? { IntersectionObserver } : {}, IntersectionObserver };
  vm.runInNewContext(source, context);
  const seen = (v, flag = true) => callback([{ target: v, isIntersecting: flag }]);
  return { loops, film, box, button, preference, document, seen, anchor };
}

test('native pause button is available before the film cards', () => {
  assert.match(html, /<button id="preview-motion" type="button" hidden>Pause film previews<\/button>/);
  assert.ok(html.indexOf('id="preview-motion"') < html.indexOf('class="screen"'));
});

test('pause persists through scrolling, modal open/close and visibility', () => {
  const { loops, film, box, button, seen, anchor, document } = fixture();
  assert.equal(button.hidden, false);
  seen(loops[0]);
  assert.equal(loops[0].playing, true);
  button.emit('click');
  assert.equal(button.textContent, 'Resume film previews');
  assert.equal(loops[0].playing, false);
  seen(loops[1]);
  assert.equal(loops[1].playing, false);
  anchor.emit('click', { preventDefault() {} });
  assert.equal(film.playing, true, 'explicit full film remains watchable');
  box.close();
  assert.ok(loops.every(v => !v.playing), 'closing film cannot override pause');
  button.emit('click');
  assert.equal(button.textContent, 'Pause film previews');
  assert.ok(loops.every(v => v.playing));
  document.hidden = true;
  document.emit('visibilitychange');
  assert.ok(loops.every(v => !v.playing));
  document.hidden = false;
  document.emit('visibilitychange');
  assert.ok(loops.every(v => v.playing));
  seen(loops[0], false);
  assert.equal(loops[0].playing, false);
});

test('reduced motion defaults paused and a changed preference stops previews', () => {
  const { loops, button, preference, seen } = fixture({ reduced: true });
  seen(loops[0]);
  assert.equal(loops[0].playing, false);
  assert.equal(button.textContent, 'Resume film previews');
  button.emit('click');
  assert.equal(loops[0].playing, true, 'explicit choice to resume');
  preference.emit('change', { matches: true });
  assert.equal(loops[0].playing, false);
  preference.emit('change', { matches: false });
  assert.equal(loops[0].playing, false, 'no automatic restart');
});

test('no observer leaves previews still and preserves direct film links', () => {
  const { loops, button, anchor } = fixture({ observer: false });
  assert.equal(button.hidden, true);
  assert.ok(loops.every(v => !v.playing));
  let prevented = false;
  anchor.emit('click', { ctrlKey: true, preventDefault() { prevented = true; } });
  assert.equal(prevented, false);
});
