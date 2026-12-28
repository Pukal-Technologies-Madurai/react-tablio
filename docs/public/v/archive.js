// Added to every archived version. It puts the version menu in the header and says that the page is an older version.
// The list is read when the page opens, so old pages also offer the versions released after them.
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
    '.archive-menu{position:relative;margin-left:-14px;font-family:inherit}',
    '.archive-menu button{display:flex;align-items:center;gap:7px;border:1px solid #d5e1d9;border-radius:6px;background:#eef4f0;color:#466156;font-size:.8125rem;font-weight:600;padding:5px 8px;white-space:nowrap;cursor:pointer}',
    '.archive-menu button:hover{background:#e3ede7}',
    '.archive-menu button::after{content:"";width:5px;height:5px;margin-top:-3px;border:solid;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);transition:transform .2s}',
    '.archive-menu button[aria-expanded=true]::after{margin-top:3px;transform:rotate(225deg)}',
    '.archive-list{position:absolute;left:0;top:calc(100% + 8px);width:250px;max-height:70vh;overflow:auto;padding:6px;background:#fff;border:1px solid #dfe8e2;border-radius:10px;box-shadow:0 12px 32px #143c3029;animation:archive-open .15s ease-out;transform-origin:top left}',
    '.archive-list[hidden]{display:none}',
    '@keyframes archive-open{from{opacity:0;transform:scale(.97) translateY(-4px)}}',
    '.archive-list ul{list-style:none;margin:0 0 6px;padding:0 0 6px;border-bottom:1px solid #dfe8e2}',
    '.archive-list a{display:block;padding:8px 10px;border-radius:6px;font-size:.875rem;color:#355247;text-decoration:none}',
    '.archive-list a:hover{background:#eef4f0}.archive-list a[aria-current]{background:#e5f3ec;color:#08664f}',
    '.archive-list strong,.archive-list small{display:block}.archive-list small{color:#5f7368;font-size:.75rem;margin-top:2px}',
    '.archive-menu :focus-visible{outline:2px solid #087f6b;outline-offset:2px}',
    '.archive-bar{position:fixed;inset:auto 0 0;z-index:20;padding:10px 16px;background:#183b32;color:#fff;font-size:.875rem;text-align:center}',
    '.archive-bar a{color:#a9efd6;text-decoration:underline}.archive-bar a:focus-visible{outline:2px solid #fff;outline-offset:2px}',
    'body{padding-bottom:64px}.sidebar{bottom:42px!important}',
    '@media(prefers-reduced-motion:reduce){.archive-list{animation:none}.archive-menu button::after{transition:none}}',
    '@media(max-width:760px){.archive-menu{margin-left:0}.archive-menu button{font-size:.75rem;padding:4px 6px}.archive-list{left:auto;right:-60px}}',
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
    var data = loaded[0], brand = loaded[1], links = [];
    var pageIn = function (item, path) {
      if (item.version === version) return '#' + path;
      if (item.version === data.current) return new URL('../index.html#' + path, base).href;
      return new URL(item.version + '/index.html#' + (item.pages && item.pages.indexOf(path) >= 0 ? path : '/'), base).href;
    };
    var link = function (item, children) {
      var a = element('a', {}, children);
      links.push(function (path) { a.href = pageIn(item, path); });
      return a;
    };
    // React Router does not announce every address change, so links are refreshed whenever they are about to be used.
    var refresh = function () { var path = location.hash.slice(1) || '/'; links.forEach(function (update) { update(path); }); };

    var button = element('button', { type: 'button', textContent: 'v' + version });
    button.setAttribute('aria-label', 'Version ' + version + '. Choose another version');
    button.setAttribute('aria-controls', 'archive-list');
    var panel = element('div', { id: 'archive-list', className: 'archive-list', hidden: true }, [
      element('ul', {}, data.versions.map(function (item) {
        var a = link(item, [element('strong', { textContent: 'v' + item.version }), element('small', { textContent: item.title + (item.version === data.current ? ' (latest)' : '') })]);
        if (item.version === version) a.setAttribute('aria-current', 'true');
        return element('li', {}, [a]);
      })),
      element('a', { href: new URL('../index.html#/releases', base).href, textContent: 'Release notes' }),
    ]);
    var menu = element('div', { className: 'archive-menu' }, [button, panel]);
    var show = function (open) { if (open) refresh(); panel.hidden = !open; button.setAttribute('aria-expanded', String(open)); };
    show(false);
    button.addEventListener('click', function () { show(panel.hidden); });
    panel.addEventListener('click', function (event) { if (event.target.closest('a')) show(false); });
    menu.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !panel.hidden) { show(false); button.focus(); } });
    menu.addEventListener('focusout', function (event) { if (event.relatedTarget && !menu.contains(event.relatedTarget)) show(false); });
    document.addEventListener('pointerdown', function (event) { if (!menu.contains(event.target)) show(false); });

    var latest = data.versions.filter(function (item) { return item.version === data.current; })[0];
    var bar = element('aside', { className: 'archive-bar' }, ['You are viewing the documentation for v' + version + '. ', link(latest, ['Go to the latest version (v' + data.current + ')'])]);
    bar.setAttribute('aria-label', 'Documentation version');
    bar.addEventListener('pointerover', refresh); bar.addEventListener('focusin', refresh); bar.addEventListener('pointerdown', refresh);
    refresh();
    document.head.append(style); brand.after(menu); document.body.append(bar);
  }).catch(function (error) { console.error(error); });
})();
