const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

test('animação respeita movimento reduzido e pausa fora da tela', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'code-rain.js'), 'utf8');
  const listeners = {};
  const preference = { matches: true, addEventListener: (event, fn) => { listeners.motion = fn; } };
  const timers = new Map();
  let nextTimer = 0;
  let draws = 0;
  let clears = 0;
  const context = {
    fillRect() {},
    fillText() { draws++; },
    clearRect() { clears++; }
  };
  const canvas = {
    parentElement: { getBoundingClientRect: () => ({ width: 400, height: 200 }) },
    getContext: () => context
  };
  const document = {
    hidden: false,
    querySelector: () => canvas,
    addEventListener: (event, fn) => { listeners[event] = fn; }
  };
  const window = {
    matchMedia: () => preference,
    setInterval: fn => { timers.set(++nextTimer, fn); return nextTimer; },
    clearInterval: id => timers.delete(id),
    addEventListener() {},
    IntersectionObserver: true
  };
  class IntersectionObserver {
    constructor(callback) { listeners.intersection = callback; }
    observe() {}
  }
  vm.runInNewContext(source, { window, document, IntersectionObserver, Math });
  listeners.intersection([{ isIntersecting: true }]);
  assert.equal(timers.size, 0);
  assert.equal(draws, 0);
  assert.ok(clears > 0);

  preference.matches = false;
  listeners.motion();
  assert.equal(timers.size, 1);
  assert.ok(draws > 0);

  listeners.intersection([{ isIntersecting: false }]);
  assert.equal(timers.size, 0);
  listeners.intersection([{ isIntersecting: true }]);
  assert.equal(timers.size, 1);
  document.hidden = true;
  listeners.visibilitychange();
  assert.equal(timers.size, 0);
});
