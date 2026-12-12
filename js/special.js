(function () {
  const app = document.getElementById('app');

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  fetch('data/specials.json')
    .then(function (r) {
      if (!r.ok) throw new Error('specials.json ' + r.status);
      return r.json();
    })
    .then(function (data) { render(data.specials || []); })
    .catch(function () {
      app.innerHTML = '<p class="error">特別編の一覧を読み込めませんでした。時間をおいて再読み込みしてください。</p>';
    });

  function render(specials) {
    const sorted = specials.slice().sort(function (a, b) { return a.number - b.number; });
    app.innerHTML =
      '<section class="hero">' +
        '<div class="kicker">特別編</div>' +
        '<h1>特別編アニメーション</h1>' +
        '<p>週次シリーズ『統計で読む日本』のテーマの中から、動きで見ると分かりやすいものをアニメーションにした特別編です。</p>' +
      '</section>' +
      '<div class="grid special-grid">' +
        sorted.map(function (sp) {
          const eps = (sp.episodes || []).map(function (ep) {
            return '<a href="series.html?ep=' + esc(ep.id) + '">' + esc(ep.label) + 'の記事を読む →</a>';
          }).join('');
          return '<article class="card special-card">' +
            '<span class="badge">特別編 第' + esc(sp.number) + '弾</span>' +
            '<h3><a href="' + esc(sp.href) + '">' + esc(sp.title) + '</a></h3>' +
            '<p>' + esc(sp.summary) + '</p>' +
            '<a class="btn" href="' + esc(sp.href) + '">アニメーションを見る →</a>' +
            (eps ? '<div class="ep-links">' + eps + '</div>' : '') +
          '</article>';
        }).join('') +
      '</div>';
  }
})();
