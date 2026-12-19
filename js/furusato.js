(function () {
  var TOP = 12;
  var COLORS = {
    '北海道':'#1a73e8','東京都':'#be123c','大阪府':'#ea8600','岩手県':'#0f766e',
    '宮崎県':'#7c3aed','福岡県':'#c2185b','静岡県':'#00838f','山梨県':'#6d4c41',
    '佐賀県':'#558b2f','鹿児島県':'#ad1457','山形県':'#283593','長野県':'#00695c',
    '兵庫県':'#4527a0','神奈川県':'#0277bd','鳥取県':'#9e9d24','福島県':'#5d4037',
    '茨城県':'#1565c0','新潟県':'#00897b','熊本県':'#d84315','千葉県':'#3949ab'
  };
  var FALLBACK = ['#5f6368','#80868b','#9aa0a6','#b06000','#137333','#a50e0e','#681da8','#007b83'];
  var STORIES = {
    2008:'制度が始まった2008年度。首位は東京都（14.5億円）で、全国計は81.4億円でした。返礼品競争が本格化する前です。',
    2009:'2009年度は北海道（12.25億円）が東京都（12.24億円）をわずかに上回り首位に。差は約270万円でした。',
    2010:'2010年度は東京都が30.4億円で再び首位。兵庫県が14.6億円で2位に入りました。',
    2011:'2011年度は東日本大震災の年。岩手県が28.7億円で首位、福島県も11.4億円で3位と、被災地への寄附が集まりました。',
    2012:'2012年度は東京都が17.4億円で首位に戻りました。全国計は104.1億円です。',
    2013:'2013年度から北海道が首位に。鳥取県が11.2億円で3位に入っています。',
    2014:'2014年度、北海道43.4億円。山形県・宮崎県など返礼品に力を入れる県が上位に並び始めます。',
    2015:'2015年度はワンストップ特例の開始で全国計が1,652.9億円へ4倍以上に。北海道150.4億円、山形県139.1億円が競りました。',
    2016:'2016年度、北海道271.2億円。山形県・宮崎県・長野県・佐賀県が続きます。',
    2017:'2017年度、北海道365.0億円。佐賀県が315.5億円で2位に上がりました。',
    2018:'2018年度は大阪府が656.4億円で首位に。泉佐野市などの返礼品が集めた年で、北海道は2位でした。',
    2019:'2019年度、返礼品ルールが法律で定められ全国計は減少。北海道が660.5億円で首位に戻り、2位鹿児島県の約2.1倍に開きました。',
    2020:'2020年度、北海道975.1億円。2位以下は400億円前後で、差がさらに開きます。',
    2021:'2021年度、北海道は1,217.5億円で1,000億円を突破。宮崎県・福岡県が2・3位です。',
    2022:'2022年度、北海道1,452.9億円。福岡県が550.9億円で2位になりました。',
    2023:'2023年度、北海道1,655.0億円。全国計は初めて1兆円を超えました。',
    2024:'2024年度、北海道1,799.6億円。宮崎県と兵庫県が582億円台で2位を競いました。',
    2025:'2025年度、北海道1,887.7億円で全体の14.2％。2位宮崎県624.7億円の約3倍です。首位の座は2019年度以降、北海道が守り続けています。'
  };

  var race = document.getElementById('race');
  var yearLabel = document.getElementById('year-label');
  var leaderTitle = document.getElementById('leader-title');
  var leaderBadge = document.getElementById('leader-badge');
  var story = document.getElementById('story');
  var slider = document.getElementById('year-slider');
  var playBtn = document.getElementById('play-btn');

  var years = [], prefs = {}, rows = {}, t = 0, playing = true, lastTs = null, holdUntil = 0;
  var DURATION_PER_YEAR = 1600; // ms

  function color(name) {
    if (COLORS[name]) return COLORS[name];
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return FALLBACK[h % FALLBACK.length];
  }
  function fmt(v) {
    return v.toLocaleString('ja-JP', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '億円';
  }
  function valueAt(name, tt) {
    var arr = prefs[name];
    var i = Math.min(Math.floor(tt), years.length - 2);
    var f = Math.min(Math.max(tt - i, 0), 1);
    if (tt >= years.length - 1) return arr[years.length - 1];
    return arr[i] + (arr[i + 1] - arr[i]) * f;
  }

  function render(tt) {
    var names = Object.keys(prefs);
    var vals = names.map(function (n) { return { name: n, v: valueAt(n, tt) }; })
      .sort(function (a, b) { return b.v - a.v; });
    var top = vals.slice(0, TOP);
    var max = top[0].v || 1;
    var rowH = race.clientHeight / TOP;
    var seen = {};
    top.forEach(function (d, rank) {
      seen[d.name] = true;
      var row = rows[d.name];
      if (!row) {
        row = document.createElement('div');
        row.className = 'race-row';
        row.innerHTML = '<span class="race-rank"></span><span class="race-name"></span>' +
          '<span class="race-track"><span class="race-bar" style="display:block"></span></span>' +
          '<span class="race-value"></span>';
        row.querySelector('.race-name').textContent = d.name;
        row.querySelector('.race-bar').style.background = color(d.name);
        race.appendChild(row);
        rows[d.name] = row;
      }
      row.style.display = 'flex';
      row.style.transform = 'translateY(' + (rank * rowH) + 'px)';
      row.classList.toggle('leader', rank === 0);
      row.querySelector('.race-rank').textContent = rank + 1;
      row.querySelector('.race-bar').style.width = Math.max(0.6, d.v / max * 100) + '%';
      row.querySelector('.race-value').textContent = fmt(d.v);
    });
    Object.keys(rows).forEach(function (n) {
      if (!seen[n]) rows[n].style.display = 'none';
    });
    var yi = Math.round(Math.min(tt, years.length - 1));
    var year = years[yi];
    yearLabel.textContent = year + '年度';
    leaderTitle.textContent = year + '年度の首位は' + top[0].name;
    var total = vals.reduce(function (s, d) { return s + d.v; }, 0);
    leaderBadge.textContent = fmt(top[0].v) + '（全体の' + (top[0].v / total * 100).toFixed(1) + '％）';
    story.textContent = STORIES[year] || '';
    if (document.activeElement !== slider) slider.value = tt;
  }

  function frame(ts) {
    if (lastTs == null) lastTs = ts;
    var dt = ts - lastTs;
    lastTs = ts;
    if (playing && ts >= holdUntil) {
      var prev = t;
      t += dt / DURATION_PER_YEAR;
      // 年度の区切りで一瞬止め、公表値を読めるようにする
      if (Math.floor(t) > Math.floor(prev) && t < years.length - 1) {
        t = Math.floor(t);
        holdUntil = ts + 650;
      }
      if (t >= years.length - 1) {
        t = years.length - 1;
        playing = false;
        playBtn.textContent = '▶ 最初から再生';
      }
      render(t);
    }
    requestAnimationFrame(frame);
  }

  playBtn.addEventListener('click', function () {
    if (!playing && t >= years.length - 1) {
      t = 0;
      playing = true;
      playBtn.textContent = '⏸ 一時停止';
      render(t);
      return;
    }
    playing = !playing;
    playBtn.textContent = playing ? '⏸ 一時停止' : '▶ 再生';
  });
  slider.addEventListener('input', function () {
    t = parseFloat(slider.value);
    playing = false;
    playBtn.textContent = t >= years.length - 1 ? '▶ 最初から再生' : '▶ 再生';
    render(t);
  });

  fetch('data/furusato_pref_series.json')
    .then(function (r) {
      if (!r.ok) throw new Error('data ' + r.status);
      return r.json();
    })
    .then(function (data) {
      years = data.years;
      prefs = data.prefectures;
      slider.max = years.length - 1;
      render(0);
      holdUntil = performance.now() + 900;
      requestAnimationFrame(frame);
    })
    .catch(function () {
      story.textContent = 'データを読み込めませんでした。時間をおいて再読み込みしてください。';
      leaderTitle.textContent = '読み込みエラー';
    });
})();
