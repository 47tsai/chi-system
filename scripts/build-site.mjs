// chi-system build-site.mjs — 組裝生成物。
// 參考架構：GOV.UK「一個頁面殼＋具名區塊」（研究報告 §3、§6）。
// 輸入：templates/base.template.html（來源檔）＋ components/*/*.html／*.css／*.js
// 輸出：templates/base.html、dist/components.css 與 runtime JS（皆為生成物，DO NOT EDIT）
// CSS 串接順序固定為 header、footer、sidebar、button、icon、base：base 在最後，
//   其中的版式開關（data-chi-layout）才能覆寫前面的版式規則；icon 在 base 之前，
//   但 icon.css 用 svg.chi-icon 提高特異度，不被 base.css 的 .chi-icon 蓋回固定尺寸。
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;

const FRAGMENTS = { header: 'header/header.html', footer: 'footer/footer.html', sidebar: 'sidebar/sidebar.html', button: 'button/button.html' };

export function buildSite() {
  let base = readFileSync(path.join(ROOT, 'templates', 'base.template.html'), 'utf8');
  for (const [name, rel] of Object.entries(FRAGMENTS)) {
    const frag = readFileSync(path.join(ROOT, 'components', rel), 'utf8');
    if (!base.includes(`<!-- chi-component:${name} -->`)) throw new Error(`base.template.html 缺少 <!-- chi-component:${name} -->`);
    base = base.replace(`<!-- chi-component:${name} -->`, frag.trim());
  }
  if (/<!-- chi-component:/.test(base)) throw new Error('base.template.html 有未組裝的元件標記');
  const out = `<!-- chi-system base.html — 生成物，DO NOT EDIT。由 scripts/build-site.mjs 從 templates/base.template.html ＋ components/*/*.html 組裝。版本 v${VERSION}。 -->\n${base}`;
  writeFileSync(path.join(ROOT, 'templates', 'base.html'), out);

  const order = ['header', 'footer', 'sidebar', 'button', 'icon', 'advanced', 'motion', 'base'];
  let css = `/* chi-system components.css — 生成物，DO NOT EDIT。由 scripts/build-site.mjs 串接 components/<元件>/*.css 產生。順序：${order.join('、')}。 */\n`;
  for (const name of order) {
    const files = readdirSync(path.join(ROOT, 'components', name)).filter((f) => f.endsWith('.css'));
    for (const f of files) css += `\n/* --- ${name}/${f} --- */\n${readFileSync(path.join(ROOT, 'components', name, f), 'utf8')}`;
  }
  mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
  writeFileSync(path.join(ROOT, 'dist', 'components.css'), css);
  writeFileSync(path.join(ROOT, 'dist', 'theme.js'), readFileSync(path.join(ROOT, 'components', 'theme', 'theme.js'), 'utf8'));
  writeFileSync(path.join(ROOT, 'dist', 'sidebar.js'), readFileSync(path.join(ROOT, 'components', 'sidebar', 'sidebar.js'), 'utf8'));
  writeFileSync(path.join(ROOT, 'dist', 'tabs.js'), readFileSync(path.join(ROOT, 'components', 'tabs', 'tabs.js'), 'utf8'));
  writeFileSync(path.join(ROOT, 'dist', 'dialog.js'), readFileSync(path.join(ROOT, 'components', 'dialog', 'dialog.js'), 'utf8'));
  writeFileSync(path.join(ROOT, 'dist', 'icon.js'), readFileSync(path.join(ROOT, 'components', 'icon', 'icon.js'), 'utf8'));
  writeFileSync(path.join(ROOT, 'dist', 'menu.js'), readFileSync(path.join(ROOT, 'components', 'menu', 'menu.js'), 'utf8'));
  writeFileSync(path.join(ROOT, 'dist', 'motion.js'), readFileSync(path.join(ROOT, 'components', 'motion', 'motion.js'), 'utf8'));
  // 預覽頁的網站清單也是生成物：由 sites/*.json 產生，預覽頁不得寫死站清單。
  const sites = readdirSync(path.join(ROOT, 'sites'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => { const s = JSON.parse(readFileSync(path.join(ROOT, 'sites', f), 'utf8')); return { id: s.id, name: s.name }; })
    .sort((a, b) => a.id.localeCompare(b.id));
  mkdirSync(path.join(ROOT, 'preview'), { recursive: true });
  writeFileSync(path.join(ROOT, 'preview', 'sites.json'), JSON.stringify(sites, null, 2) + '\n');

  // 每份站設定都產生一份可獨立部署的起始頁。
  // 站點功能內容仍由各站自行提供；此輸出只負責一致的共用殼與預設佔位導覽。
  const outputRoot = path.join(ROOT, 'dist', 'sites');
  rmSync(outputRoot, { recursive: true, force: true });
  // dist 可作獨立部署根目錄：複製所有站點實際引用的 Logo，不依賴 repo root。
  const distLogoRoot = path.join(ROOT, 'dist', 'logo');
  rmSync(distLogoRoot, { recursive: true, force: true });
  const logoFiles = new Set(sites.flatMap((entry) => {
    const site = JSON.parse(readFileSync(path.join(ROOT, 'sites', entry.id + '.json'), 'utf8'));
    return [site.logoLight, site.logoDark];
  }));
  for (const logo of logoFiles) {
    const source = path.join(ROOT, logo);
    const destination = path.join(ROOT, 'dist', logo);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, readFileSync(source));
  }
  for (const entry of sites) {
    const site = JSON.parse(readFileSync(path.join(ROOT, 'sites', entry.id + '.json'), 'utf8'));
    const escapeHtml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const slots = {
      '{{slots.actions}}': '',
      '{{slots.subnav}}': '<a href="#" aria-current="page">連結一</a><a href="#">連結二</a><a href="#">連結三</a>',
      '{{slots.nav}}': '<a href="#" aria-current="page"><span class="chi-sidebar__icon" aria-hidden="true">◆</span><span class="chi-sidebar__label">連結一</span></a><a href="#"><span class="chi-sidebar__icon" aria-hidden="true">◆</span><span class="chi-sidebar__label">連結二</span></a><a href="#"><span class="chi-sidebar__icon" aria-hidden="true">◆</span><span class="chi-sidebar__label">連結三</span></a>',
    };
    const values = {
      '{{site.brand}}': escapeHtml(site.brand),
      '{{site.layout}}': site.layout === 'sidebar' ? 'sidebar' : 'header',
      '{{site.id}}': escapeHtml(site.id),
      '{{site.url}}': escapeHtml(site.url),
      '{{site.name}}': escapeHtml(site.name),
      '{{site.logoLight}}': '../../' + escapeHtml(site.logoLight),
      '{{site.logoDark}}': '../../' + escapeHtml(site.logoDark),
      '{{version}}': 'v' + VERSION,
      ...slots,
    };
    let html = readFileSync(path.join(ROOT, 'templates', 'base.html'), 'utf8');
    for (const [placeholder, value] of Object.entries(values)) html = html.split(placeholder).join(value);
    html = html
      .replaceAll('../dist/tokens.css', '../../tokens.css')
      .replaceAll('../dist/components.css', '../../components.css')
      .replaceAll('../dist/theme.js', '../../theme.js')
      .replaceAll('../dist/sidebar.js', '../../sidebar.js')
      .replaceAll('../dist/tabs.js', '../../tabs.js')
      .replaceAll('../dist/dialog.js', '../../dialog.js')
      .replaceAll('../dist/menu.js', '../../menu.js')
      .replaceAll('../dist/motion.js', '../../motion.js');
    const htmlWithoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
    if (/\{\{[^}]+\}\}/.test(htmlWithoutComments)) throw new Error('網站輸出仍有未填 placeholder：' + site.id);
    const siteDir = path.join(outputRoot, site.id);
    mkdirSync(siteDir, { recursive: true });
    writeFileSync(path.join(siteDir, 'index.html'), html);
  }
  return { version: VERSION, sites: sites.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = buildSite();
  console.log(`base.html、components.css、preview/sites.json、dist/logo/、dist/sites/*/index.html 已生成（版本 v${r.version}，${r.sites} 站）`);
}