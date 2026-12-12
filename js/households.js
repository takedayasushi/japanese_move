(async function () {
  const $ = id => document.getElementById(id);
  const categories = [
    { key: 'share_1person_pct', label: '1人世帯', color: '#1a73e8' },
    { key: 'share_2person_pct', label: '2人世帯', color: '#9ec5f5' },
    { key: 'share_3person_pct', label: '3人世帯', color: '#7c93ad' },
    { key: 'share_4person_pct', label: '4人世帯', color: '#cbd5e1' },
    { key: 'share_5plus_pct', label: '5人以上世帯', color: '#f1eadf' }
  ];
  const prefOrder = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
  const stories = {
    1970: '平均3.45人。まだ3〜4人以上の家族が当たり前の時代です。',
    1975: '平均3.32人。世帯数は増えながら、1軒の中は少しずつ小さくなります。',
    1980: '平均3.25人。家の数は3,602万世帯まで増えました。',
    1985: '平均3.17人。縮小は止まらず、世帯数だけが伸び続けます。',
    1990: '平均3.01人。3人を割り込む直前まで来ました。',
    1995: '平均2.85人。この5年ごとの系列では、初めて3人を下回ります。',
    2000: '平均2.70人。次の2005年から、下の100軒の内訳が描けるようになります。',
    2005: '平均2.58人。内訳データ開始。100軒のうち1人世帯は29.5%（約30軒）です。',
    2010: '1人世帯は32.4%。青い家が3分の1に迫ります。',
    2015: '1人世帯は34.5%。2人世帯との差が広がります。',
    2020: '1人世帯は38.0%。4割が目前です。',
    2025: '1人世帯が41.4%（約41軒）となり、初めて4割を突破しました。'
  };

  function parseCsv(text) {
    const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
    const head = lines[0].split(',');
    return lines.slice(1).map(line => {
      const cells = line.split(',');
      return Object.fromEntries(head.map((h, i) => [h, cells[i] ?? '']));
    });
  }
  function largestRemainder(values) {
    const floors = values.map(v => Math.floor(v));
    let rest = 100 - floors.reduce((a, b) => a + b, 0);
    const order = values.map((v, i) => [v - floors[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (let i = 0; rest > 0; i = (i + 1) % order.length) { floors[order[i][1]]++; rest--; }
    return floors;
  }
  const fmtPct = v => `${Number(v).toFixed(1)}%`;
  const fmtMan = v => `${Math.round(Number(v) / 10000).toLocaleString('ja-JP')}万世帯`;

  let timeRows, prefRows;
  try {
    const [a, b] = await Promise.all([
      fetch('data/household_1970-2025.csv').then(r => { if (!r.ok) throw new Error('time'); return r.text(); }),
      fetch('data/household_prefectures_2025.csv').then(r => { if (!r.ok) throw new Error('pref'); return r.text(); })
    ]);
    timeRows = parseCsv(a).map(r => ({ ...r, year: Number(r.year) })).sort((x, y) => x.year - y.year);
    prefRows = parseCsv(b);
  } catch (e) {
    $('stage-title').textContent = 'データを読み込めませんでした';
    $('story').textContent = '元データCSVの読み込みに失敗しました。ページを再読み込みしてください。';
    return;
  }

  const national2025 = timeRows.find(r => r.year === 2025);
  const prefMap = new Map(prefRows.map(r => [r.prefecture, r]));
  const prefOptions = [{ name: '全国', single: Number(national2025.share_1person_pct), households: national2025.general_households, persons: national2025.persons_per_general_household }]
    .concat(prefOrder.map(name => {
      const r = prefMap.get(name);
      return { name, single: Number(r.single_share_pct), households: r.general_households, persons: r.persons_per_general_household };
    }));

  const grid = $('house-grid');
  const tiles = [];
  for (let i = 0; i < 100; i++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tile';
    b.addEventListener('click', () => { $('tile-detail').textContent = b.dataset.detail; });
    grid.appendChild(b); tiles.push(b);
  }

  let mode = new URLSearchParams(location.search).get('mode') === 'pref' ? 'pref' : 'time';
  let yearIndex = 0;
  let prefName = '全国';
  let timer = null;

  function renderGrid(parts) {
    // parts: [{label, pct, color}]
    const counts = largestRemainder(parts.map(p => p.pct));
    let cursor = 0;
    parts.forEach((part, pi) => {
      for (let i = 0; i < counts[pi]; i++) {
        const tile = tiles[cursor];
        // 左上から波のように色が変わるよう、位置に応じて遅延させる
        tile.style.transitionDelay = `${(Math.floor(cursor / 10) + (cursor % 10)) * 28}ms`;
        cursor++;
        tile.classList.remove('unknown');
        tile.style.background = part.color;
        tile.dataset.detail = `${part.label}：${fmtPct(part.pct)}（100軒表示では${counts[pi]}軒）`;
        tile.setAttribute('aria-label', tile.dataset.detail);
        tile.title = tile.dataset.detail;
      }
    });
    $('legend').innerHTML = parts.map((p, i) =>
      `<span class="legend-item"><span class="swatch" style="background:${p.color}"></span>${p.label} ${fmtPct(p.pct)}（${counts[i]}軒）</span>`).join('');
    $('tile-detail').textContent = 'タイルをタップ／クリックすると、区分と正確な割合を表示します。';
    return counts;
  }

  function renderGridPlaceholder(year) {
    // 構成比データのない年は内訳を推測で描かず、斜線タイル＋明示で見せる
    tiles.forEach((tile, i) => {
      tile.style.transitionDelay = `${(Math.floor(i / 10) + (i % 10)) * 28}ms`;
      tile.classList.add('unknown');
      tile.style.background = '';
      tile.dataset.detail = '世帯人員別の内訳データは2005年以降のため、この年の内訳は表示していません。';
      tile.setAttribute('aria-label', tile.dataset.detail);
      tile.title = tile.dataset.detail;
    });
    $('grid-placeholder').hidden = false;
    $('grid-placeholder-sub').textContent = `${year}年：内訳が描けるまであと${2005 - year}年`;
    $('legend').innerHTML = '';
    $('tile-detail').textContent = '内訳データは2005年から。上の平均人員と総世帯数は1970年から表示しています。';
  }

  function renderTime() {
    const row = timeRows[yearIndex];
    const avg = Number(row.persons_per_household_total);
    const hasShares = row.share_1person_pct !== '' && row.share_1person_pct != null;
    $('year-slider').value = String(yearIndex);
    $('year-label').textContent = `${row.year}年`;
    $('story').textContent = stories[row.year] || '';
    $('stage-title').textContent = `${row.year}年：平均${avg.toFixed(2)}人${hasShares ? `、1人世帯${fmtPct(row.share_1person_pct)}` : ''}`;
    $('stage-badge').textContent = '平均人員＋100軒の内訳';
    $('grid-title').textContent = '100軒の内訳（世帯人員別）';

    // 上：平均人員ピクトグラム（1970〜2025年を通して更新）
    const full = Math.floor(avg), frac = avg - full;
    $('people').innerHTML = Array.from({ length: full }, () => '<span class="person"></span>').join('')
      + (frac > 0 ? `<span class="person partial" style="opacity:${(0.25 + frac * 0.75).toFixed(2)};transform:scaleY(${(0.45 + frac * 0.55).toFixed(2)})"></span>` : '');
    $('avg-persons').textContent = `${avg.toFixed(2)}人`;
    $('total-households').textContent = fmtMan(row.households_total);
    $('total-bar-fill').style.width = `${(Number(row.households_total) / Number(national2025.households_total) * 100).toFixed(1)}%`;

    // 下：100軒グリッド（2005年以降は内訳、それより前は明示付きプレースホルダー）
    if (hasShares) {
      $('grid-placeholder').hidden = true;
      $('mode-note').textContent = '左上から1人・2人・3人・4人・5人以上の順に整列配置しています。';
      renderGrid(categories.map(c => ({ label: c.label, pct: Number(row[c.key]), color: c.color })));
    } else {
      $('mode-note').textContent = 'この時期は世帯人員別構成比の手元データがないため、100軒の内訳は描いていません。';
      renderGridPlaceholder(row.year);
    }

    $('summary').innerHTML = `<dl><dt>平均人員（総世帯）</dt><dd>${avg.toFixed(2)}人</dd><dt>1人世帯</dt><dd>${hasShares ? fmtPct(row.share_1person_pct) : '—（2005年から）'}</dd><dt>総世帯数</dt><dd>${fmtMan(row.households_total)}</dd><dt>人口</dt><dd>${Math.round(Number(row.population) / 10000).toLocaleString('ja-JP')}万人</dd></dl>`;
  }

  function renderPref() {
    const p = prefOptions.find(x => x.name === prefName) || prefOptions[0];
    $('pref-select').value = p.name;
    document.querySelectorAll('.preset').forEach(b => b.classList.toggle('active', b.dataset.name === p.name));
    $('stage-title').textContent = `2025年 ${p.name}：100軒のうち単独世帯は${fmtPct(p.single)}`;
    $('stage-badge').textContent = '都道府県モード';
    $('avg-panel').hidden = true;
    $('grid-placeholder').hidden = true;
    $('grid-title').textContent = '100軒の内訳（単独世帯かどうか）';
    $('story').textContent = p.name === '東京都'
      ? '東京は53.0%。100軒のうち53軒が1人世帯で、唯一の過半数です。'
      : `${p.name}の単独世帯割合は${fmtPct(p.single)}。全国41.4%、東京53.0%と比べてみてください。`;
    $('mode-note').textContent = '※都道府県別は単独世帯割合のみの2区分表示です。';
    renderGrid([
      { label: '単独（1人世帯）', pct: p.single, color: '#1a73e8' },
      { label: 'それ以外（2人以上世帯）', pct: 100 - p.single, color: '#e2e8f0' }
    ]);
    $('summary').innerHTML = `<dl><dt>単独世帯割合</dt><dd>${fmtPct(p.single)}</dd><dt>一般世帯数</dt><dd>${fmtMan(p.households)}</dd><dt>1世帯当たり人員</dt><dd>${Number(p.persons).toFixed(2)}人</dd></dl>`;
  }

  const STEP_MS = 1600;      // 5年ごとの1コマ
  const END_HOLD_MS = 3000;  // 2025年で少し止めてから最初に戻る
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setMode(next, push = true) {
    mode = next; stop();
    $('mode-time').classList.toggle('active', mode === 'time');
    $('mode-pref').classList.toggle('active', mode === 'pref');
    $('mode-time').setAttribute('aria-selected', String(mode === 'time'));
    $('mode-pref').setAttribute('aria-selected', String(mode === 'pref'));
    $('time-controls').hidden = mode !== 'time';
    $('pref-controls').hidden = mode !== 'pref';
    if (push) history.replaceState(null, '', mode === 'pref' ? 'households.html?mode=pref' : 'households.html');
    if (mode === 'time') {
      $('avg-panel').hidden = false;
      renderTime();
      if (!reducedMotion) startPlay();  // 開いたら自動でアニメーションが始まる
    } else {
      renderPref();
    }
  }
  function stop() {
    if (timer) clearTimeout(timer);
    timer = null; $('play-btn').textContent = '▶ 再生';
  }
  function startPlay() {
    if (timer) return;
    $('play-btn').textContent = '⏸ 一時停止';
    const tick = () => {
      if (yearIndex >= timeRows.length - 1) {
        // 最終年で少し見せてから1970年へ戻って繰り返す
        timer = setTimeout(() => { yearIndex = 0; renderTime(); timer = setTimeout(tick, STEP_MS); }, END_HOLD_MS);
        return;
      }
      yearIndex++;
      renderTime();
      timer = setTimeout(tick, STEP_MS);
    };
    timer = setTimeout(tick, STEP_MS);
  }
  $('play-btn').addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (yearIndex >= timeRows.length - 1) { yearIndex = 0; renderTime(); }
    startPlay();
  });
  $('year-slider').addEventListener('input', e => { stop(); yearIndex = Number(e.target.value); renderTime(); });
  $('mode-time').addEventListener('click', () => setMode('time'));
  $('mode-pref').addEventListener('click', () => setMode('pref'));
  $('pref-select').innerHTML = prefOptions.map(p => `<option value="${p.name}">${p.name}（${fmtPct(p.single)}）</option>`).join('');
  $('pref-select').addEventListener('change', e => { prefName = e.target.value; renderPref(); });
  const presets = ['全国', '東京都', '大阪府', '山形県', '奈良県'];
  $('preset-row').innerHTML = presets.map(name => {
    const p = prefOptions.find(x => x.name === name);
    const short = name.replace(/[都府県]$/, '');
    return `<button type="button" class="preset" data-name="${name}">${short} ${fmtPct(p.single)}</button>`;
  }).join('');
  $('preset-row').addEventListener('click', e => {
    const b = e.target.closest('.preset'); if (!b) return;
    prefName = b.dataset.name; renderPref();
  });

  setMode(mode, false);
})();
