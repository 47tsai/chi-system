import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const motionCss = read('../components/motion/motion.css');
const buttonCss = read('../components/button/button.css');
const sidebarCss = read('../components/sidebar/sidebar.css');
const baseCss = read('../components/base/base.css');
const tokensCss = read('../dist/tokens.css');

function loadChiNumber(reduced = false) {
  const sandbox = {
    window: {
      matchMedia: () => ({ matches: reduced }),
    },
    document: {
      readyState: 'complete',
      querySelectorAll: () => [],
      addEventListener: () => {},
    },
  };
  sandbox.window.window = sandbox.window;
  vm.runInNewContext(read('../components/motion/motion.js'), sandbox);
  return sandbox.window.ChiNumber;
}

test('motion tokens are generated with layout/number durations and both easings', () => {
  assert.ok(tokensCss.includes('--chi-motion-duration-layout: 420ms;'));
  assert.ok(tokensCss.includes('--chi-motion-duration-number: 640ms;'));
  assert.ok(tokensCss.includes('--chi-motion-ease-out: cubic-bezier(0.22, 1, 0.36, 1);'));
  assert.ok(tokensCss.includes('--chi-motion-ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1);'));
});

test('ChiNumber.html renders digit columns with thousands separator and full aria-label', () => {
  const ChiNumber = loadChiNumber();
  const html = ChiNumber.html(12345, { label: '12,345 個網站' });
  assert.ok(html.includes('aria-label="12,345 個網站"'));
  assert.ok(html.includes('aria-hidden="true"'));
  assert.equal((html.match(/data-chi-digit=/g) || []).length, 5);
  assert.ok(html.includes('chi-number__sep'));
  assert.ok(html.includes('translateY(-5em)'));
  assert.equal(ChiNumber.format(1234567), '1,234,567');
});

test('ChiNumber respects prefers-reduced-motion by rendering plain formatted text', () => {
  const ChiNumber = loadChiNumber(true);
  const html = ChiNumber.html(1234);
  assert.ok(!html.includes('data-chi-digit'));
  assert.ok(html.includes('>1,234</span>'));
});

test('button keeps 6px radius token and rebounds only when enabled', () => {
  assert.ok(buttonCss.includes('border-radius: var(--chi-radius-sm);'));
  assert.ok(buttonCss.includes('.chi-btn:active:not(:disabled) { transform: scale(0.97); }'));
  assert.ok(buttonCss.includes('var(--chi-motion-ease-spring)'));
});

test('switch thumb and tabs use spring easing; sidebar transitions width for layout yielding', () => {
  assert.ok(baseCss.includes('transition: transform var(--chi-motion-duration-base) var(--chi-motion-ease-spring);'));
  assert.ok(baseCss.includes('.chi-tab:active:not(:disabled)'));
  assert.ok(sidebarCss.includes('width var(--chi-motion-duration-layout) var(--chi-motion-ease-spring)'));
  assert.ok(!sidebarCss.includes('transition: background-color'));
});

test('reduced motion disables motion primitives and number strips', () => {
  assert.ok(motionCss.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(motionCss.includes('.chi-number__strip'));
  assert.ok(motionCss.includes('transition: none;'));
  assert.ok(baseCss.includes('.chi-switch__input::after,'));
});
