/* Public controls. All demo inputs stay on this page. */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var button = e.target.closest('[data-bsi-print]');
    if (button) {
      e.preventDefault();
      if (!button.disabled) window.print();
      return;
    }
    var story=e.target.closest('[data-story]');
    if (story) {
      var map=story.closest('.ax-map'), n=story.dataset.story;
      map.dataset.floor=n;
      map.querySelectorAll('[data-story]').forEach(function(b) {b.setAttribute('aria-pressed',String(b===story));});
      map.querySelectorAll('[data-info]').forEach(function(a) {a.hidden=a.dataset.info!==n;});
    }
    var month=e.target.closest('[data-free]');
    if (month) {
      var sheet=month.closest('.ax-sheet');
      sheet.querySelectorAll('[data-free]').forEach(function(b) {b.setAttribute('aria-pressed',String(b===month));});
      var reduction=3200000*Number(month.dataset.free)/24;
      sheet.querySelector('[data-enr]').textContent=Math.round(3325000-reduction).toLocaleString('ko-KR');
      sheet.querySelector('[data-rebate]').textContent=(reduction?'−':'')+Math.round(reduction).toLocaleString('ko-KR')+'원';
      sheet.querySelector('[data-rent-bar]').style.width=((3200000-reduction)/3325000*100)+'%';
    }
  });
  // Only one current result belongs in the print tree. This also supports
  // Ctrl+P, iOS print and browsers without :has(). Never include the entry form.
  function resetPrint() {
    var old=document.getElementById('bsi-print-root');
    if (old) old.remove();
    document.body.classList.remove('has-bsi-paper');
  }
  window.addEventListener('beforeprint',function(){
    resetPrint();
    var summary=document.querySelector('main .bsi-paper');
    if (!summary) return;
    var page=summary.cloneNode(true);
    page.id='bsi-print-root';
    page.removeAttribute('hidden');
    page.removeAttribute('aria-hidden');
    document.body.appendChild(page);
    document.body.classList.add('has-bsi-paper');
  });
  window.addEventListener('afterprint',resetPrint);
})();
