// Added to every archived version. It puts a link to the version page in the header and says that the page is an older version.
// That page belongs to the latest docs, so old pages also offer the versions released after them, however many there are.
(function () {
  var script = document.currentScript, version = script.dataset.version, base = new URL('.', script.src);
  var element = function (tag, props, children) {
    var node = Object.assign(document.createElement(tag), props);
    (children || []).forEach(function (child) { node.append(child); });
    return node;
  };
  var style = element('style', { textContent: [
    // Replaces the label or menu that was built into the archived page, which cannot know newer versions.
    '.version-pill,.version-menu{display:none!important}',
    '.archive-menu{display:inline-flex;align-items:center;border:1px solid var(--border,#d5e1d9);border-radius:8px;color:var(--text,#466156)!important;font:600 .8125rem/1.4 inherit;padding:5px 9px;white-space:nowrap;text-decoration:none}',
    '.archive-menu:hover{background:var(--mint,#e3ede7)}.archive-menu:focus-visible{outline:2px solid #087f6b;outline-offset:2px}',
    '.archive-bar{position:fixed;inset:auto 0 0;z-index:20;padding:10px 16px;background:#183b32;color:#fff;font-size:.875rem;text-align:center}',
    '.archive-bar a{color:#a9efd6;text-decoration:underline}.archive-bar a:focus-visible{outline:2px solid #fff;outline-offset:2px}',
    'body{padding-bottom:64px}.sidebar{bottom:42px!important}',
  ].join('\n') });

  // React draws the header after this script has started.
  var topbar = new Promise(function (resolve) {
    var find = function () { var brand = document.querySelector('.topbar .brand'); if (brand) resolve(brand); return brand; };
    if (find()) return;
    var observer = new MutationObserver(function () { if (find()) observer.disconnect(); });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  var list = fetch(new URL('versions.json', base)).then(function (response) {
    if (!response.ok) throw new Error('Version list: ' + response.status);
    return response.json();
  });

  Promise.all([list, topbar]).then(function (loaded) {
    var data = loaded[0], brand = loaded[1];
    var home = function (path) { return new URL('../index.html#' + path, base).href; };
    var menu = element('a', { className: 'archive-menu', textContent: 'v' + version });
    menu.setAttribute('aria-label', 'v' + version + '. Choose another version');
    var latest = element('a', { textContent: 'Go to the latest version (v' + data.current + ')' });
    var bar = element('aside', { className: 'archive-bar' }, ['You are viewing the documentation for v' + version + '. ', latest]);
    bar.setAttribute('aria-label', 'Documentation version');
    // React Router does not announce every address change, so links are refreshed whenever they are about to be used.
    var refresh = function () {
      var path = location.hash.slice(1).split('?')[0] || '/';
      // Until 0.6 the documentation started at the root address.
      if (path === '/') path = '/docs';
      latest.href = home(path);
      menu.href = home('/versions?from=' + encodeURIComponent(version) + '&page=' + encodeURIComponent(path));
    };
    [menu, bar].forEach(function (part) { ['pointerover', 'focusin', 'pointerdown'].forEach(function (type) { part.addEventListener(type, refresh); }); });
    refresh();
    document.head.append(style); brand.after(menu); document.body.append(bar);
  }).catch(function (error) { console.error(error); });
})();
