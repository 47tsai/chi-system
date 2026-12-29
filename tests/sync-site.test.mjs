// sync-site.test.mjs — scripts/sync-site.mjs 回歸測試。
// 以暫存目錄假造目標站，驗證：依站設定複製 dist 子集逐字一致、
// release.json 只換版號與 commit 且保留原格式與本站 version、
// dry-run 不寫檔、--check 差異時 exit 1、同步後重跑無差異、
// 未登錄站自動偵測子集、錯誤輸入 exit 2。
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'sync-site.mjs');
const VERSION = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const HEAD = execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const NAV_FILES = ['tokens.css', 'components.css', 'theme.js', 'sidebar.js', 'icon.js', 'tabs.js', 'dialog.js', 'motion.js'];

function run(args) {
  return spawnSync('node', [SCRIPT, '--allow-dirty', ...args], { encoding: 'utf8' });
}

function makeSite(t, { site = 'nav', release } = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'sync-site-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, 'release.json'), release ?? [
    '{',
    '  "chiSystemVersion": "0.0.1",',
    '  "chiSystemCommit": "0000000000000000000000000000000000000000",',
    '  "site": "' + site + '",',
    '  "version": "9.9.9"',
    '}',
    '',
  ].join('\n'));
  return dir;
}

test('nav 同步：子集逐字複製、release.json 只換版號與 commit', (t) => {
  const target = makeSite(t);
  const result = run(['--site', 'nav', '--target', target]);
  assert.equal(result.status, 0, result.stderr);
  for (const rel of NAV_FILES) {
    assert.ok(
      readFileSync(path.join(target, 'chi-system', rel))
        .equals(readFileSync(path.join(ROOT, 'dist', rel))),
      rel + ' 應與 dist 逐字一致',
    );
  }
  // 子集以外的 dist 檔案不應被複製。
  assert.equal(existsSync(path.join(target, 'chi-system', 'menu.js')), false);
  const release = JSON.parse(readFileSync(path.join(target, 'release.json'), 'utf8'));
  assert.deepEqual(release, {
    chiSystemVersion: VERSION,
    chiSystemCommit: HEAD,
    site: 'nav',
    version: '9.9.9',
  });
});

test('dry-run 不寫檔；--check 有差異 exit 1、同步後 exit 0 且重跑無差異', (t) => {
  const target = makeSite(t);
  const dry = run(['--site', 'nav', '--target', target, '--dry-run']);
  assert.equal(dry.status, 0, dry.stderr);
  assert.equal(existsSync(path.join(target, 'chi-system')), false);
  assert.match(readFileSync(path.join(target, 'release.json'), 'utf8'), /0\.0\.1/);

  const checkStale = run(['--site', 'nav', '--target', target, '--check']);
  assert.equal(checkStale.status, 1, checkStale.stderr);

  assert.equal(run(['--site', 'nav', '--target', target]).status, 0);
  const checkFresh = run(['--site', 'nav', '--target', target, '--check']);
  assert.equal(checkFresh.status, 0, checkFresh.stderr);
  assert.match(checkFresh.stdout, /無差異/);
});

test('release.json 原格式保留：欄位順序與縮排不變', (t) => {
  const target = makeSite(t, {
    site: 'status',
    release: '{\n  "site": "status",\n  "version": "1.1.2",\n' +
      '  "chiSystemVersion": "0.0.1",\n' +
      '  "chiSystemCommit": "0000000000000000000000000000000000000000"\n}\n',
  });
  const result = run(['--site', 'status', '--target', target]);
  assert.equal(result.status, 0, result.stderr);
  const text = readFileSync(path.join(target, 'release.json'), 'utf8');
  assert.ok(text.indexOf('"site"') < text.indexOf('"version"'), '欄位順序應保留');
  assert.match(text, new RegExp('"chiSystemVersion": "' + VERSION.replaceAll('.', '\\.') + '"'));
  assert.match(text, new RegExp('"chiSystemCommit": "' + HEAD + '"'));
  assert.match(text, /"version": "1\.1\.2"/);
});

test('未登錄站自動偵測既有 vendored 子集，站方檔案保留不動', (t) => {
  const target = makeSite(t, { site: 'demo' });
  mkdirSync(path.join(target, 'public', 'chi-system'), { recursive: true });
  writeFileSync(path.join(target, 'public', 'chi-system', 'tokens.css'), 'stale');
  writeFileSync(path.join(target, 'public', 'chi-system', 'README.md'), 'site note');
  writeFileSync(path.join(target, 'public', 'release.json'),
    readFileSync(path.join(target, 'release.json'), 'utf8'));
  const result = run(['--site', 'demo', '--target', target]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(readFileSync(path.join(target, 'public', 'chi-system', 'tokens.css'))
    .equals(readFileSync(path.join(ROOT, 'dist', 'tokens.css'))));
  assert.equal(readFileSync(path.join(target, 'public', 'chi-system', 'README.md'), 'utf8'), 'site note');
  assert.equal(existsSync(path.join(target, 'public', 'chi-system', 'theme.js')), false);
});

test('錯誤輸入 exit 2：目標不存在、site 不一致、dist 無此檔', (t) => {
  const target = makeSite(t);
  assert.equal(run(['--site', 'nav', '--target', path.join(target, 'nope')]).status, 2);
  assert.equal(run(['--site', 'fg', '--target', target]).status, 2);
  assert.equal(
    run(['--site', 'nav', '--target', target, '--files', 'no-such.css']).status, 2);
  assert.equal(run(['--target', target]).status, 2);
});
