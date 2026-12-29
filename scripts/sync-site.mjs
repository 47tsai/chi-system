// chi-system sync-site.mjs — 把 dist 子集同步到目標站並更新其 release.json。
// 各站以 vendored 方式釘版（見 docs/RELEASE.md §4、§5）：本站 repo 內放一份
// chi-system/ 複本，只複製該站實際引用的檔案。本腳本依站設定把需要的
// dist 檔案逐字複製過去，並把 release.json 的 chiSystemVersion／
// chiSystemCommit 更新為本 repo 目前的版本與 HEAD commit；本站自己的
// version 欄位與 release.json 原有格式（欄位順序、縮排）一律保留。
// Node 無依賴，直接用 node 跑；用法見 docs/RELEASE.md §5。
//   node scripts/sync-site.mjs --site nav --target /path/to/nav
//   node scripts/sync-site.mjs --site nav --target /path/to/nav --dry-run
//   node scripts/sync-site.mjs --site nav --target /path/to/nav --check
// 額外參數：--vendored-dir <目標站內的相對路徑>、--release <release.json
// 相對路徑>、--files <逗號分隔的 dist 相對路徑>、--allow-dirty。
// Exit code：0＝同步完成（或 --check 無差異）；1＝--check 發現待同步差異；
// 2＝用法／輸入／repo 錯誤（訊息印在 stderr，不印 stack trace）。
import { execFileSync } from 'node:child_process';
import {
  existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');

// 站設定：vendored 目錄與 release.json 在目標站 repo 內的相對路徑，以及
// 該站引用的 dist 子集。2026-12-19 逐站核對現行 vendored 內容後登錄；
// 子集有增減時改這裡（或用 --files 覆寫一次），不要手改目標站的複本。
// 未登錄的站（例如 h、auth、chigacha）走自動偵測：找既有的 chi-system/
// 目錄，同步其中與 dist 同名的檔案，release.json 取 vendored 目錄的
// 上一層；偵測不到就用 --vendored-dir／--release／--files 明確指定。
const SITE_CONFIG = {
  nav: {
    vendoredDir: 'chi-system',
    release: 'release.json',
    files: ['tokens.css', 'components.css', 'theme.js', 'sidebar.js', 'icon.js', 'tabs.js', 'dialog.js', 'motion.js'],
  },
  fg: {
    vendoredDir: 'site/chi-system',
    release: 'site/release.json',
    files: ['tokens.css', 'components.css', 'theme.js', 'motion.js', 'logo/fg-b.png', 'logo/fg-w.png'],
  },
  merch: {
    vendoredDir: 'public/chi-system',
    release: 'public/release.json',
    files: ['tokens.css', 'components.css', 'theme.js', 'sidebar.js'],
  },
  status: {
    vendoredDir: 'chi-system',
    release: 'release.json',
    files: ['tokens.css', 'components.css', 'theme.js', 'icon.js', 'motion.js'],
  },
  substracker: {
    vendoredDir: 'public/chi-system',
    release: 'public/release.json',
    files: ['tokens.css', 'components.css', 'theme.js', 'motion.js'],
  },
  sms: {
    vendoredDir: 'public/chi-system',
    release: 'public/release.json',
    files: ['tokens.css', 'components.css', 'theme.js', 'motion.js'],
  },
};

// 自動偵測時依序試的 vendored 目錄位置（目標站 repo 內相對路徑）。
const VENDORED_CANDIDATES = ['chi-system', 'public/chi-system', 'site/chi-system'];

const usage = () => [
  '用法：',
  '  node scripts/sync-site.mjs --site <站 id> --target <目標站 repo 路徑> [--dry-run|--check]',
  '  額外參數：--vendored-dir <相對路徑>、--release <相對路徑>、',
  '            --files <dist 相對路徑,逗號分隔>、--allow-dirty',
  '  已登錄站設定：' + Object.keys(SITE_CONFIG).join('、') + '；未登錄的站自動偵測既有 vendored 目錄。',
  '  --dry-run 只列差異不寫檔；--check 同 dry-run 且有差異時 exit 1（供 CI 用）。',
  '  exit 0＝完成／無差異；1＝--check 有待同步差異；2＝用法／輸入／repo 錯誤。',
].join('\n');

function fail(message) {
  console.error('錯誤：' + message);
  console.error(usage());
  process.exit(2);
}

function parseArgs(argv) {
  const args = {
    site: null, target: null, vendoredDir: null, release: null, files: null,
    dryRun: false, check: false, allowDirty: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const takeValue = (name) => {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) fail(name + ' 需要一個值');
      i++;
      return value;
    };
    if (arg === '--site') args.site = takeValue('--site');
    else if (arg === '--target') args.target = takeValue('--target');
    else if (arg === '--vendored-dir') args.vendoredDir = takeValue('--vendored-dir');
    else if (arg === '--release') args.release = takeValue('--release');
    else if (arg === '--files') {
      args.files = takeValue('--files').split(',').map((f) => f.trim()).filter(Boolean);
      if (args.files.length === 0) fail('--files 至少要列一個檔案');
    } else if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--check') { args.check = true; args.dryRun = true; }
    else if (arg === '--allow-dirty') args.allowDirty = true;
    else if (arg === '--help' || arg === '-h') {
      console.log(usage());
      process.exit(0);
    } else {
      fail('未知參數：' + arg);
    }
  }
  if (!args.site) fail('未指定 --site <站 id>');
  if (!args.target) fail('未指定 --target <目標站 repo 路徑>');
  return args;
}

function runGit(gitArgs) {
  try {
    return execFileSync('git', ['-C', REPO_ROOT, ...gitArgs], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return null;
  }
}

// 相對路徑不得跳出目標站 repo（防 --vendored-dir ../ 之類誤寫）。
function resolveInside(base, rel, label) {
  const resolved = path.resolve(base, rel);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    fail(label + ' 必須位於目標站 repo 內：' + rel);
  }
  return resolved;
}

function listFilesRecursive(dir, prefix = '') {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    if (entry.isDirectory()) out.push(...listFilesRecursive(path.join(dir, entry.name), rel));
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const targetRoot = path.resolve(args.target);
if (!existsSync(targetRoot) || !statSync(targetRoot).isDirectory()) {
  fail('目標站路徑不存在或不是目錄：' + targetRoot);
}
if (targetRoot === REPO_ROOT || targetRoot.startsWith(REPO_ROOT + path.sep)) {
  fail('目標站不可是 chi-system 本身或其子目錄：' + targetRoot);
}

// 來源版本與 commit：版本取 package.json，commit 取本 repo HEAD。
// dist 或 package.json 有未提交變更時，複製過去的內容與寫進 release.json
// 的 commit 對不上，預設擋下；--allow-dirty 明確放行（測試／本機試跑用）。
let sourceVersion;
try {
  sourceVersion = JSON.parse(readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')).version;
} catch (error) {
  fail('package.json 無法解析：' + error.message);
}
if (typeof sourceVersion !== 'string' || !sourceVersion.trim()) {
  fail('package.json 缺少 version');
}
const sourceCommit = runGit(['rev-parse', '--verify', 'HEAD^{commit}']);
if (!sourceCommit) {
  fail('無法取得 chi-system HEAD commit（本腳本需在 chi-system clone 內執行）');
}
if (!args.allowDirty) {
  const dirty = runGit(['status', '--porcelain', '--', 'dist', 'package.json']);
  if (dirty) {
    fail('dist 或 package.json 有未提交變更，同步內容將與 commit ' +
      sourceCommit.slice(0, 7) + ' 對不上；先提交，或加 --allow-dirty 明確放行。\n' + dirty);
  }
}
const tagCommit = runGit(['rev-list', '-n', '1', 'v' + sourceVersion]);
if (tagCommit !== sourceCommit) {
  console.error('警告：HEAD ' + sourceCommit.slice(0, 7) + ' 不是 v' + sourceVersion +
    ' tag 的 commit，release.json 將釘住未發版的 commit（見 docs/RELEASE.md §2）。');
}

// 站設定：登錄表優先，CLI 參數逐項覆寫；未登錄的站自動偵測。
const config = { ...(SITE_CONFIG[args.site] || {}) };
if (args.vendoredDir) config.vendoredDir = args.vendoredDir;
if (args.release) config.release = args.release;
if (args.files) config.files = args.files;

if (!config.vendoredDir) {
  const found = VENDORED_CANDIDATES.filter((rel) => {
    const dir = path.join(targetRoot, rel);
    return existsSync(dir) && statSync(dir).isDirectory();
  });
  if (found.length !== 1) {
    fail('站 ' + args.site + ' 未登錄設定，且自動偵測 vendored 目錄' +
      (found.length === 0 ? '找不到（試過 ' + VENDORED_CANDIDATES.join('、') + '）'
        : '找到多個（' + found.join('、') + '）') +
      '；請用 --vendored-dir 明確指定。');
  }
  config.vendoredDir = found[0];
}
const vendoredRoot = resolveInside(targetRoot, config.vendoredDir, '--vendored-dir');

if (!config.files) {
  // 自動偵測子集：vendored 目錄中與 dist 同名的既有檔案（README 等
  // 站方自己的檔案不在 dist 內，自然排除、不會被動到）。
  if (!existsSync(vendoredRoot)) {
    fail('vendored 目錄不存在且未指定 --files，無法決定要同步的子集：' + config.vendoredDir);
  }
  config.files = listFilesRecursive(vendoredRoot)
    .filter((rel) => existsSync(path.join(DIST_DIR, rel)))
    .sort();
  if (config.files.length === 0) {
    fail('vendored 目錄內沒有與 dist 同名的檔案，無法自動偵測子集：' + config.vendoredDir);
  }
}
for (const rel of config.files) {
  if (rel.startsWith('/') || rel.split('/').includes('..')) {
    fail('--files 只能列 dist 內的相對路徑：' + rel);
  }
  if (!existsSync(path.join(DIST_DIR, rel))) {
    fail('dist 內沒有這個檔案：' + rel);
  }
}

if (!config.release) {
  config.release = path.join(path.dirname(config.vendoredDir), 'release.json');
}
const releasePath = resolveInside(targetRoot, config.release, '--release');
if (!existsSync(releasePath)) {
  fail('找不到 release.json：' + config.release +
    '；先依 docs/RELEASE.md §4 在目標站建立，或用 --release 指定位置。');
}
let releaseText;
let release;
try {
  releaseText = readFileSync(releasePath, 'utf8');
  release = JSON.parse(releaseText);
} catch (error) {
  fail('release.json 無法解析：' + config.release + '：' + error.message);
}
for (const field of ['chiSystemVersion', 'chiSystemCommit', 'site', 'version']) {
  if (typeof release[field] !== 'string' || !release[field].trim()) {
    fail('release.json 缺少或空白欄位 ' + field + '：' + config.release);
  }
}
if (release.site !== args.site) {
  fail('release.json 的 site 是 ' + release.site + '，與 --site ' + args.site + ' 不一致');
}

// 逐檔比對（byte 層級），決定 same／updated／new。
const plan = config.files.map((rel) => {
  const source = readFileSync(path.join(DIST_DIR, rel));
  const destPath = path.join(vendoredRoot, rel);
  const exists = existsSync(destPath);
  const same = exists && readFileSync(destPath).equals(source);
  return { rel, source, destPath, status: same ? 'same' : exists ? 'updated' : 'new' };
});
const extraFiles = existsSync(vendoredRoot)
  ? listFilesRecursive(vendoredRoot).filter((rel) => !config.files.includes(rel)).sort()
  : [];

// release.json 只換 chiSystemVersion／chiSystemCommit 兩個值，
// 以字串取代保留原格式（欄位順序、縮排、本版本 version 欄位不動）。
const replaceField = (text, field, value) => {
  const re = new RegExp('("' + field + '"\\s*:\\s*")[^"]*(")');
  if (!re.test(text)) fail('release.json 找不到欄位 ' + field + '：' + config.release);
  return text.replace(re, '$1' + value + '$2');
};
const newReleaseText = replaceField(
  replaceField(releaseText, 'chiSystemVersion', sourceVersion),
  'chiSystemCommit', sourceCommit,
);
const releaseChanged = newReleaseText !== releaseText;

console.log('站點：' + args.site + '（目標 ' + targetRoot + '）');
console.log('來源：chi-system v' + sourceVersion + '（' + sourceCommit + '）');
console.log('vendored 目錄：' + config.vendoredDir + '；release.json：' + config.release);
for (const item of plan) {
  const label = { same: '相同', updated: '更新', new: '新增' }[item.status];
  console.log('  [' + label + '] ' + config.vendoredDir + '/' + item.rel);
}
for (const rel of extraFiles) {
  console.log('  [保留] ' + config.vendoredDir + '/' + rel + '（不在同步子集內，不動）');
}
console.log('  [' + (releaseChanged ? '更新' : '相同') + '] ' + config.release +
  '（chiSystemVersion ' + release.chiSystemVersion + ' → ' + sourceVersion +
  '，chiSystemCommit ' + release.chiSystemCommit.slice(0, 7) + ' → ' +
  sourceCommit.slice(0, 7) + '，本站 version ' + release.version + ' 不動）');

const changed = plan.filter((item) => item.status !== 'same');
const hasChanges = changed.length > 0 || releaseChanged;

if (args.dryRun) {
  console.log(hasChanges
    ? '結果（dry-run，未寫檔）：' + changed.length + ' 個檔案待同步' +
      (releaseChanged ? '，release.json 待更新' : '') + '。'
    : '結果（dry-run，未寫檔）：已是最新，無差異。');
  process.exit(args.check && hasChanges ? 1 : 0);
}

for (const item of changed) {
  mkdirSync(path.dirname(item.destPath), { recursive: true });
  writeFileSync(item.destPath, item.source);
}
if (releaseChanged) writeFileSync(releasePath, newReleaseText);
console.log(hasChanges
  ? '結果：已同步 ' + changed.length + ' 個檔案' +
    (releaseChanged ? '並更新 release.json' : '') +
    '。請在目標站跑本站 validate／CI 後再提交（見 docs/RELEASE.md §5）。'
  : '結果：已是最新，無差異，未寫入任何檔案。');
