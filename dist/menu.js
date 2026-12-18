/* chi-system Menu — 漢堡下拉選單 runtime（進階版規格 §5.2）。
 * 用法：<button class="chi-hamburger" type="button" data-chi-menu-toggle
 *         aria-controls="chi-menu" aria-expanded="false" aria-label="選單"><i></i><i></i><i></i></button>
 *       <nav class="chi-menu" id="chi-menu" aria-label="本站導覽">…</nav>
 * 點按鈕開合、點連結收合、Escape 收合並把焦點還給按鈕、點選單外收合。 */
(function () {
  function bind(root) {
    var scope = root || document;
    scope.querySelectorAll('[data-chi-menu-toggle]').forEach(function (button) {
      if (button.dataset.chiMenuBound) return;
      button.dataset.chiMenuBound = 'true';
      var menu = document.getElementById(button.getAttribute('aria-controls') || '');
      if (!menu) return;
      function setOpen(open) {
        menu.classList.toggle('open', open);
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      function isOpen() { return menu.classList.contains('open'); }
      button.addEventListener('click', function () { setOpen(!isOpen()); });
      menu.addEventListener('click', function (event) {
        if (event.target.closest('a')) setOpen(false);
      });
      document.addEventListener('click', function (event) {
        if (isOpen() && !menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && isOpen()) { setOpen(false); button.focus(); }
      });
    });
  }
  window.ChiMenu = { bind: bind };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { bind(); });
  else bind();
})();
