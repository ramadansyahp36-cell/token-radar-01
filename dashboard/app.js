// Token Radar — radar-2 dashboard. Static page, no network: all data comes
// from window.RADAR (data.js, written by main.ts from the sealed snapshot).
//
// Views: the board (sortable, filterable), a detail view for every protocol
// (click a row, or open #detail=<slug>), the live-token view, and the model
// view. A filtered view is #filter=category:<name>, #filter=watchlist or
// #filter=chain:<name>, so the screenshots are reproducible links.
(function () {
  'use strict';
  var D = window.RADAR;
  if (!D || !Array.isArray(D.rows)) {
    document.getElementById('rows').innerHTML =
      '<tr><td colspan="9">No radar data found: data.js did not load.</td></tr>';
    return;
  }

  var $ = function (id) { return document.getElementById(id); };
  var rows = D.rows;
  var bySlug = {};
  rows.forEach(function (r) { bySlug[r.slug] = r; });

  function money(n) {
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'K';
    return '$' + n;
  }
  function moneyFull(n) { return '$' + n.toLocaleString('en-US'); }
  function pct(g) {
    if (g === null || g === undefined) return '<span class="flat">—</span>';
    var cls = g > 0 ? 'up' : g < 0 ? 'down' : 'flat';
    var sign = g > 0 ? '+' : '';
    return '<span class="' + cls + '">' + sign + g.toFixed(1) + '%</span>';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ageText(days) {
    if (days === null || days === undefined) return '—';
    if (days < 30) return days + 'd';
    if (days < 365) return Math.round(days / 30) + 'mo';
    return (days / 365).toFixed(1) + 'y';
  }

  // ---- header, stats, source -------------------------------------------
  var watchlistSet = {};
  D.watchlist.forEach(function (s) { watchlistSet[s] = true; });
  var top = rows[0];
  var med = rows[Math.floor(rows.length / 2)];
  $('meta').innerHTML =
    'Snapshot <b>' + esc(D.as_of) + '</b> · DefiLlama sealed snapshot<br>' +
    'Model <b>' + esc(D.model_version) + '</b> · comparables-calibrated<br>' +
    'Floor <b>' + money(D.floor_usd) + '</b> · ' + D.rows.length + ' rows';
  $('stats').innerHTML =
    '<div class="stat"><div class="k">Watchlist</div><div class="v">' + D.watchlist_size + '</div><div class="d">pre-token, ≥ ' + money(D.floor_usd) + ' TVL</div></div>' +
    '<div class="stat"><div class="k">Board rows</div><div class="v">' + D.board_size + '</div><div class="d">' + D.early_size + ' early finds below the floor</div></div>' +
    '<div class="stat"><div class="k">Top implied value</div><div class="v amber">' + money(top.implied_value_usd) + '</div><div class="d">' + esc(top.name) + '</div></div>' +
    '<div class="stat"><div class="k">Median implied value</div><div class="v">' + money(med.implied_value_usd) + '</div><div class="d">across ' + D.board_size + ' rows</div></div>' +
    '<div class="stat"><div class="k">Overall multiple</div><div class="v">' + D.overall_multiple.toFixed(2) + '×</div><div class="d">median mcap / TVL, live tokens</div></div>';
  $('source').textContent = 'Source: ' + D.source + '. Snapshot as of ' + D.as_of + '.';

  // ---- filters ----------------------------------------------------------
  var cats = [], chains = [];
  rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category);
    (r.chains || []).forEach(function (c) { if (chains.indexOf(c) < 0) chains.push(c); });
  });
  cats.sort(); chains.sort();
  cats.forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c; $('cat').appendChild(o);
  });
  chains.forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c; $('chain').appendChild(o);
  });
  var state = { q: '', cat: '', chain: '', sort: 'value', watch: false, selected: null };

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var list = rows.filter(function (r) {
      if (state.watch && !watchlistSet[r.slug]) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (q && (r.name + ' ' + r.slug + ' ' + (r.category || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var s = state.sort;
    list.sort(function (a, b) {
      if (s === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (s === 'growth') return (b.change_7d || 0) - (a.change_7d || 0);
      if (s === 'age') return (b.age_days || 0) - (a.age_days || 0);
      if (s === 'name') return a.name < b.name ? -1 : 1;
      return a.rank - b.rank;
    });
    return list;
  }

  function renderBoard() {
    var list = filtered();
    var html = list.map(function (r) {
      var w = r.tvl_usd >= D.floor_usd ? '<span class="tag watch">WATCHLIST</span>' : '';
      return '<tr data-slug="' + esc(r.slug) + '"' + (state.selected === r.slug ? ' class="selected"' : '') + '>' +
        '<td class="num">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span><span class="tag">PRE-TOKEN</span>' + w +
        '<br><span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td class="chains">' + esc((r.chains || []).slice(0, 3).join(', ') || '—') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageText(r.age_days) + '</td>' +
        '<td class="num val">' + money(r.implied_value_usd) + '</td>' +
        '<td class="num">' + r.multiple.toFixed(2) + '×</td></tr>';
    }).join('');
    $('rows').innerHTML = html || '<tr><td colspan="9">No protocols match this filter.</td></tr>';
    $('count').textContent = list.length + ' of ' + rows.length + ' protocols';
  }

  function renderLive() {
    $('live-rows').innerHTML = D.live.map(function (p) {
      return '<tr><td><span class="name">' + esc(p.name) + '</span><br><span class="slug">' + esc(p.slug) + '</span></td>' +
        '<td>' + esc(p.category || '—') + '</td>' +
        '<td class="num">' + money(p.tvl_usd) + '</td>' +
        '<td class="num">' + (p.mcap_usd === null ? '—' : money(p.mcap_usd)) + '</td>' +
        '<td class="num">' + (p.multiple === null ? '—' : p.multiple.toFixed(2) + '×') + '</td>' +
        '<td class="num">' + pct(p.change_7d) + '</td></tr>';
    }).join('');
  }

  function renderModel() {
    var m = D.model;
    $('method').innerHTML =
      '<h2>How the implied value is worked out</h2>' +
      '<p>Every row is priced from the snapshot alone — its TVL, its 7-day growth, how long it has run with no token, and how many chains it is on. No protocol name is ever special-cased; the same function scores every row.</p>' +
      '<div class="formula">implied = TVL × multiple(category) × growth × maturity × breadth<br>' +
      'multiple(category) = median mcap/TVL of live tokens in the category (≥3 comps),<br>' +
      '&nbsp;&nbsp;clamped to [0.05, 1.00]; otherwise the snapshot-wide median (' + D.overall_multiple.toFixed(2) + '×)<br>' +
      'growth = 1 + 0.50 × tanh(change_7d / 75)&nbsp;&nbsp;— a 7-day spike saturates, it cannot dominate<br>' +
      'maturity = 0.55 + 0.45 × ln(1 + age_days) / ln(1 + 1095)&nbsp;&nbsp;— unknown listing date counts as 180 days<br>' +
      'breadth = 1 + 0.02 per extra chain, at most 1.10</div>' +
      '<p>Why comparables: a lending protocol and a DEX do not sell for the same multiple of TVL, and the market already says so — the live tokens in the snapshot are the price list. Why dampened growth: the snapshot’s largest 7-day move is over +4,000%, and a single week like that is noise, not value. Why log-age: a protocol that has run for years with no token has had longer to build the users a launch prices, but each extra year matters less than the last.</p>' +
      '<ul><li>“Pre-token” means the snapshot <em>records</em> no token — never that the protocol has none.</li>' +
      '<li>Wrapped, staked and bridged products are left out: they are a token that already trades, in another form.</li>' +
      '<li>Implied value is this entry’s claim, not a prediction of whether or when a token is issued.</li></ul>';
    $('cal-rows').innerHTML = D.multiples.map(function (x) {
      return '<tr><td>' + esc(x.category) + '</td><td class="num">' + x.comparables + '</td><td class="num">' + x.multiple.toFixed(2) + '×</td></tr>';
    }).join('');
  }

  // ---- detail view ------------------------------------------------------
  function comparablesFor(row) {
    return D.live.filter(function (p) { return p.category === row.category; }).slice(0, 5);
  }
  function renderDetail(slug) {
    var r = bySlug[slug];
    state.selected = slug;
    if (!r) { $('detail-body').hidden = true; $('detail-empty').hidden = false; return; }
    var comps = comparablesFor(r);
    var compHtml = comps.length ? '<table class="board compact"><thead><tr><th>Live comparable</th><th class="num">Mcap / TVL</th></tr></thead><tbody>' +
      comps.map(function (p) {
        return '<tr><td>' + esc(p.name) + '</td><td class="num">' + (p.multiple === null ? '—' : p.multiple.toFixed(2) + '×') + '</td></tr>';
      }).join('') + '</tbody></table>' :
      '<p class="note">No live-token protocol in the ' + esc(r.category || 'same') + ' category — this row is priced at the snapshot-wide median multiple of ' + D.overall_multiple.toFixed(2) + '×.</p>';
    var maxMult = 1.0;
    $('detail-body').innerHTML =
      '<h2>' + esc(r.name) + '</h2>' +
      '<p class="cat">Rank #' + r.rank + ' · ' + esc(r.category || 'Uncategorised') + ' · ' + esc((r.chains || []).join(', ') || '—') + ' · ' + esc(r.slug) + '</p>' +
      '<dl class="kv">' +
      '<dt>Implied launch value</dt><dd class="val">' + moneyFull(r.implied_value_usd) + '</dd>' +
      '<dt>TVL</dt><dd>' + moneyFull(r.tvl_usd) + '</dd>' +
      '<dt>7-day TVL change</dt><dd>' + (r.change_7d === null ? 'not reported' : (r.change_7d > 0 ? '+' : '') + r.change_7d.toFixed(2) + '%') + '</dd>' +
      '<dt>Running with no token</dt><dd>' + (r.age_days === null ? 'unknown listing date' : r.age_days + ' days') + '</dd>' +
      '<dt>Listed</dt><dd>' + esc(r.listed_at || '—') + '</dd></dl>' +
      '<h2>How the value is built</h2>' +
      '<p class="note">TVL $' + r.tvl_usd.toLocaleString('en-US') + ' × multiple ' + r.multiple.toFixed(2) + '× (' + r.comparables + ' live comparables in ' + esc(r.category || 'its category') + ')</p>' +
      '<dl class="kv">' +
      '<dt>Comparable multiple</dt><dd>' + r.multiple.toFixed(2) + '×</dd>' +
      '<dt>Growth multiplier</dt><dd>' + r.growth_multiplier.toFixed(3) + '×</dd>' +
      '<dt>Maturity multiplier</dt><dd>' + r.maturity_multiplier.toFixed(3) + '×</dd>' +
      '<dt>Chain-breadth multiplier</dt><dd>' + r.breadth_multiplier.toFixed(2) + '×</dd></dl>' +
      '<div class="bar"><i style="width:' + Math.round((r.multiple / maxMult) * 100) + '%"></i></div>' +
      '<h2>Live comparables — ' + esc(r.category || 'category') + '</h2>' + compHtml +
      '<h2>Farm plan — six steps</h2>' +
      '<ol class="steps">' + r.farm_steps.map(function (s) {
        var parts = s.split(' Cost: ');
        var head = parts[0] || s;
        var tail = parts[1] ? 'Cost: ' + parts[1] : '';
        return '<li><b>' + esc(head) + '</b><span>' + esc(tail) + '</span></li>';
      }).join('') + '</ol>' +
      '<p class="note">This plan is a starting point, not advice. Never pay anyone to claim an airdrop, and check every step on the protocol’s own site first.</p>';
    $('detail-body').hidden = false;
    $('detail-empty').hidden = true;
    renderBoard();
  }

  function clearDetail() {
    state.selected = null;
    $('detail-body').hidden = true;
    $('detail-empty').hidden = false;
    renderBoard();
  }

  // ---- tabs, events, hash routing ---------------------------------------
  function showView(name) {
    document.querySelectorAll('.tab').forEach(function (t) {
      var on = t.getAttribute('data-view') === name;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('view-board').hidden = name !== 'board';
    $('view-live').hidden = name !== 'live';
    $('view-model').hidden = name !== 'model';
    $('toolbar').style.display = name === 'board' ? '' : 'none';
    if (name === 'live') renderLive();
    if (name === 'model') renderModel();
  }
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { showView(t.getAttribute('data-view')); });
  });
  $('rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-slug]');
    if (tr) renderDetail(tr.getAttribute('data-slug'));
  });
  $('q').addEventListener('input', function () { state.q = $('q').value; renderBoard(); });
  $('cat').addEventListener('change', function () { state.cat = $('cat').value; renderBoard(); });
  $('chain').addEventListener('change', function () { state.chain = $('chain').value; renderBoard(); });
  $('sort').addEventListener('change', function () { state.sort = $('sort').value; renderBoard(); });
  $('watch').addEventListener('change', function () { state.watch = $('watch').checked; renderBoard(); });

  function applyHash() {
    var h = window.location.hash || '';
    var m;
    if ((m = h.match(/#detail=([A-Za-z0-9._-]+)/))) { showView('board'); renderDetail(m[1]); return; }
    if ((m = h.match(/#filter=category:(.+)/))) { state.cat = decodeURIComponent(m[1]); $('cat').value = state.cat; }
    else if (h.indexOf('#filter=watchlist') === 0) { state.watch = true; $('watch').checked = true; }
    else if ((m = h.match(/#filter=chain:(.+)/))) { state.chain = decodeURIComponent(m[1]); $('chain').value = state.chain; }
    else if ((m = h.match(/#filter=(.+)/))) { state.q = decodeURIComponent(m[1]); $('q').value = state.q; }
    clearDetail();
  }
  window.addEventListener('hashchange', applyHash);

  renderBoard();
  renderLive();
  renderModel();
  applyHash();
})();
