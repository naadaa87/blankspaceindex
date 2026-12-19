/* 사이트 검색 — 색인을 한 번 내려받아 브라우저에서만 찾는다. 검색어는 어디로도 전송되지 않는다. */
(function () {
  var form = document.getElementById('srch');
  if (!form) return;
  var input = document.getElementById('q');
  var out = document.getElementById('srch-out');
  var chips = document.getElementById('srch-chips');
  var DATA = null, pending = null;

  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function mark(text, terms) {
    var h = esc(text);
    terms.forEach(function (t) {
      if (t.length < 2) return;
      h = h.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>');
    });
    return h;
  }

  function score(item, terms) {
    var t = norm(item.t), s = norm(item.s), k = norm((item.k || []).join(' ')), sec = norm(item.sec);
    var n = 0;
    for (var i = 0; i < terms.length; i++) {
      var q = terms[i], hit = 0;
      if (t.indexOf(q) === 0) hit += 60;
      else if (t.indexOf(q) > -1) hit += 40;
      if (k.indexOf(q) > -1) hit += 25;
      if (sec.indexOf(q) > -1) hit += 10;
      if (s.indexOf(q) > -1) hit += 12;
      if (!hit) return 0;           // 모든 말이 들어 있어야 한다
      n += hit;
    }
    return n + (item.w || 0);
  }

  function render(q) {
    var terms = norm(q).split(' ').filter(function (x) { return x.length >= 2; });
    if (!terms.length) { out.innerHTML = ''; return; }
    if (!DATA) { out.innerHTML = '<p class="srch__st">색인을 불러오는 중입니다…</p>'; pending = q; return; }
    var hits = [];
    for (var i = 0; i < DATA.length; i++) {
      var sc = score(DATA[i], terms);
      if (sc) hits.push([sc, DATA[i]]);
    }
    hits.sort(function (a, b) { return b[0] - a[0]; });
    if (window.bsiTrack) window.bsiTrack('search_run');
    if (!hits.length) {
      out.innerHTML = '<p class="srch__st">‘' + esc(q) + '’에 해당하는 글을 찾지 못했습니다. 다른 말로 찾아보시거나 <a href="/apply/?kind=consult">상담 신청</a>으로 바로 물어보셔도 됩니다.</p>';
      return;
    }
    var top = hits.slice(0, 30);
    var html = '<p class="srch__st">' + top.length + '건' + (hits.length > 30 ? ' (상위 30건)' : '') + '</p><ul class="srch__list">';
    top.forEach(function (h) {
      var it = h[1];
      html += '<li class="srch__item"><a href="' + it.u + '">' +
        '<span class="srch__sec">' + esc(it.sec || '') + '</span>' +
        '<span class="srch__t">' + mark(it.t, terms) + '</span>' +
        (it.s ? '<span class="srch__s">' + mark(it.s, terms) + '</span>' : '') +
        '</a></li>';
    });
    out.innerHTML = html + '</ul>';
  }

  fetch('/search-index.json').then(function (r) { return r.json(); }).then(function (j) {
    DATA = j;
    if (pending) { render(pending); pending = null; }
  }).catch(function () {
    out.innerHTML = '<p class="srch__st">색인을 불러오지 못했습니다. 새로고침해 보시거나 <a href="/insights/">자료실</a>에서 직접 찾아보세요.</p>';
  });

  var timer;
  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { render(input.value); }, 140);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); render(input.value); });
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    input.value = b.getAttribute('data-q');
    render(input.value);
    input.focus();
  });

  // 주소에 ?q= 가 있으면 바로 찾아 준다 (다른 검색엔진에서 들어온 경우)
  var m = location.search.match(/[?&]q=([^&]*)/);
  if (m) { input.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); render(input.value); }
})();
