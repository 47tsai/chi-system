import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const advancedCss = read('../components/advanced/advanced.css');
const tokensCss = read('../dist/tokens.css');
const menuJs = read('../components/menu/menu.js');
const headerHtml = read('../components/header/header.html');
const template = read('../templates/base.template.html');

test('advanced tokens: tech accent, gold, grid, watermark in both themes', () => {
  assert.match(tokensCss, /--chi-color-accent-tech: #2563EB/);
  assert.match(tokensCss, /\[data-chi-theme="dark"\] \{[^}]*--chi-color-accent-tech: #6FD3F2/s);
  assert.match(tokensCss, /--chi-color-gold: #8F5D00/);
  assert.match(tokensCss, /--chi-color-gold: #E8C476/);
  assert.match(tokensCss, /--chi-color-grid-line:/);
  assert.match(tokensCss, /--chi-color-watermark:/);
  assert.match(tokensCss, /\[data-chi-density="showcase"\]/);
  assert.match(tokensCss, /\[data-chi-density="tool"\]/);
  assert.match(tokensCss, /\[data-chi-density="data"\]/);
});

test('dark primary button is tech accent, brand retreats to identity', () => {
  assert.match(tokensCss, /\[data-chi-theme="dark"\] \{[^}]*--chi-button-primary-background: #6FD3F2/s);
  assert.doesNotMatch(tokensCss, /\[data-chi-theme="dark"\]\[data-chi-brand="nav"\] \{[^}]*--chi-button-primary-background/s);
});

test('hamburger: three equal lines, middle tech accent, no frame, X on open', () => {
  assert.match(advancedCss, /\.chi-hamburger \{[^}]*border: none/s);
  assert.match(advancedCss, /\.chi-hamburger i \{[^}]*height: var\(--chi-advanced-hamburger-line\)/s);
  assert.match(advancedCss, /\.chi-hamburger i:nth-child\(2\) \{ background: var\(--chi-color-accent-tech\)/);
  assert.match(advancedCss, /aria-expanded="true".*rotate\(45deg\)/s);
  assert.match(headerHtml, /chi-hamburger chi-header__menu-btn/);
  assert.match(template, /chi-sidebar__trigger chi-hamburger/);
});

test('menu runtime: toggle, escape, outside click, focus return', () => {
  assert.match(menuJs, /window\.ChiMenu = \{ bind: bind \}/);
  assert.match(menuJs, /aria-expanded/);
  assert.match(menuJs, /event\.key === 'Escape'/);
  assert.match(menuJs, /button\.focus\(\)/);
  assert.match(template, /<script src="\.\.\/dist\/menu\.js" defer><\/script>/);
});

test('advanced components present: hero, search, tags, link card, stat, data list, grid card', () => {
  for (const cls of ['chi-hero', 'chi-watermark', 'chi-display', 'chi-search', 'chi-kbd',
    'chi-taglist', 'chi-link-card', 'chi-stat__num', 'chi-data-row', 'chi-grid-card', 'chi-chip']) {
    assert.ok(advancedCss.includes('.' + cls), cls);
  }
  assert.match(advancedCss, /\.chi-stat__num \{[^}]*color: var\(--chi-color-gold\)/s);
});
