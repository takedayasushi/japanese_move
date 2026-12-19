(async function () {
  const app = document.getElementById('app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const imageCache = new Map();

  async function loadImage(img) {
    const src = img.dataset.src;
    if (!src) return;
    try {
      if (!imageCache.has(src)) {
        imageCache.set(src, fetch(src).then(r => {
          if (!r.ok) throw new Error(src);
          return r.text();
        }).then(t => 'data:image/png;base64,' + t.trim()));
      }
      img.src = await imageCache.get(src);
    } catch (e) {
      img.alt = (img.alt || 'グラフ') + '（読み込みに失敗しました）';
    }
  }
  function hydrateImages(root) {
    root.querySelectorAll('img[data-src]').forEach(loadImage);
  }

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  document.getElementById('lightbox-close').addEventListener('click', () => { lightbox.hidden = true; });
  lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lightbox.hidden = true; });

  let episodes;
  try {
    const res = await fetch('data/episodes.json');
    if (!res.ok) throw new Error('episodes.json');
    episodes = (await res.json()).episodes.slice().sort((a, b) => a.number - b.number);
  } catch (e) {
    app.innerHTML = '<p class="error">シリーズの目録データを読み込めませんでした。</p>';
    return;
  }

  const epId = new URLSearchParams(location.search).get('ep');
  if (!epId) renderList(); else renderDetail(epId);

  function renderList() {
    const sorted = episodes.slice().sort((a, b) => b.number - a.number);
    const latest = sorted[0];
    document.title = '統計で読む日本';
    app.innerHTML = `
      <section class="hero">
        <div class="kicker">週次シリーズ</div>
        <h1>統計で読む日本</h1>
        <p>公的統計を毎週1テーマずつ取り上げ、グラフと元データ、出典を添えて読み解きます。</p>
      </section>
      <div class="related"><strong>特別編アニメーション</strong>：<a href="special.html">特別編一覧</a> ／ <a href="index.html">人口移動（県間移動アニメ）</a> ／ <a href="households.html">100軒の家・単身化アニメ</a> ／ <a href="furusato.html">ふるさと納税・首位の変遷</a></div>
      <article class="pickup">
        <div>${latest.charts && latest.charts[0] ? `<img data-src="${esc(latest.charts[0].src)}" alt="${esc(latest.charts[0].alt)}">` : ''}</div>
        <div>
          <span class="badge">最新 第${latest.number}回</span><span class="date">${esc(latest.date)}</span>
          <h2>${esc(latest.title)}</h2>
          <p class="summary">${esc(latest.summary)}</p>
          <a class="btn" href="series.html?ep=${esc(latest.id)}">この回を読む →</a>
        </div>
      </article>
      <h2 class="section-title">これまでの回</h2>
      <div class="grid">
        ${sorted.map(ep => `
          <article class="card">
            <span class="badge">第${ep.number}回</span><span class="date">${esc(ep.date)}</span>
            <h3><a href="series.html?ep=${esc(ep.id)}">${esc(ep.title)}</a></h3>
            <p>${esc(ep.summary)}</p>
          </article>`).join('')}
      </div>`;
    hydrateImages(app);
  }

  function csvTable(csvText) {
    const lines = csvText.replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(0, 200);
    if (!lines.length) return '';
    const rows = lines.map(line => line.split(','));
    const head = rows[0].map(c => `<th>${esc(c)}</th>`).join('');
    const body = rows.slice(1).map(r => '<tr>' + r.map(c => `<td>${esc(c)}</td>`).join('') + '</tr>').join('');
    return `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  async function renderDetail(id) {
    const idx = episodes.findIndex(e => e.id === id || String(e.number) === String(Number(id)));
    if (idx < 0) {
      app.innerHTML = '<p class="error">指定された回が見つかりませんでした。<a href="series.html">一覧へ戻る</a></p>';
      return;
    }
    const ep = episodes[idx];
    const prev = episodes[idx - 1];
    const next = episodes[idx + 1];
    document.title = `第${ep.number}回 ${ep.title}｜統計で読む日本`;
    const nav = `<nav class="prev-next">
      <span>${prev ? `<a href="series.html?ep=${esc(prev.id)}">← 第${prev.number}回</a>` : ''}</span>
      <span>${next ? `<a href="series.html?ep=${esc(next.id)}">第${next.number}回 →</a>` : ''}</span>
    </nav>`;
    const csvs = ep.csvs && ep.csvs.length ? ep.csvs : (ep.csv ? [{label:'元データ（CSV）', src:ep.csv}] : []);
    app.innerHTML = `
      <article class="article">
        <div class="breadcrumb"><a href="series.html">統計で読む日本</a> ＞ 第${ep.number}回</div>
        ${nav}
        <span class="badge">第${ep.number}回</span><span class="date">${esc(ep.date)}</span>
        <h1>${esc(ep.title)}</h1>
        <p class="lead">${esc(ep.summary)}</p>
        ${(ep.charts || []).map(ch => `
          <figure class="chart">
            <img data-src="${esc(ch.src)}" alt="${esc(ch.alt)}" title="クリックで拡大">
            <figcaption>${esc(ch.caption || '')}</figcaption>
          </figure>`).join('')}
        ${csvs.length ? `<div class="data-links">
          <strong>元データ</strong>：
          ${csvs.map(c => `<a href="${esc(c.src)}" download>${esc(c.label)}（CSV）</a>`).join(' ／ ')}
          <details id="csv-details"><summary>数値表を開く（先頭のCSV）</summary><div id="csv-table"><p class="loading">読み込み中...</p></div></details>
        </div>` : ''}
        ${(ep.sections || []).map(sec => `
          <section>
            <h2>${esc(sec.heading)}</h2>
            ${(sec.paragraphs || []).map(p => `<p>${esc(p)}</p>`).join('')}
            ${sec.points && sec.points.length ? `<div class="points"><strong>ポイント</strong><ul>${sec.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}
          </section>`).join('')}
        ${ep.question ? `<section class="question"><h2>考える問い</h2><p>${esc(ep.question)}</p></section>` : ''}
        ${ep.relatedEpisode ? `<div class="related"><a href="series.html?ep=${esc(ep.relatedEpisode.id)}">${esc(ep.relatedEpisode.label)} →</a></div>` : ''}
        ${ep.relatedAnimation ? `<div class="related"><a href="${esc(ep.relatedAnimation.href)}">${esc(ep.relatedAnimation.label)} →</a></div>` : ''}
        <section class="sources">
          <h2>出典・注記</h2>
          <ul>${(ep.sources || []).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
          ${(ep.notes || []).map(n => `<p>${esc(n)}</p>`).join('')}
        </section>
        ${nav}
      </article>`;
    hydrateImages(app);
    app.querySelectorAll('.chart img').forEach(img => {
      img.addEventListener('click', async () => {
        await loadImage(img);
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;
        lightbox.hidden = false;
      });
    });
    const details = document.getElementById('csv-details');
    if (details && csvs.length) {
      details.addEventListener('toggle', async () => {
        const box = document.getElementById('csv-table');
        if (!details.open || box.dataset.loaded) return;
        try {
          const r = await fetch(csvs[0].src);
          if (!r.ok) throw new Error(csvs[0].src);
          box.innerHTML = csvTable(await r.text());
        } catch (e) {
          box.innerHTML = '<p class="error">CSVを読み込めませんでした。ダウンロードリンクからご確認ください。</p>';
        }
        box.dataset.loaded = '1';
      });
    }
  }
})();
