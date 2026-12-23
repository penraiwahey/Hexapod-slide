{
const $ = s => document.querySelector(s), root = document.documentElement;
const slides = [...document.querySelectorAll('section')], main = slides.filter(s => !('extra' in s.dataset)).length;
const embed = new URLSearchParams(location.search).has('embed');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const VERBS = ['พบ', 'เก็บ', 'แยก', 'ส่ง'];
let cur = -1, popup = null, idle, typed = '', running = null;
root.classList.toggle('embed', embed);
root.classList.toggle('novt', !document.startViewTransition);

// องค์ประกอบที่สร้างจากข้อมูล
$('#dots').innerHTML = Array.from({length: 100}, (_, i) => `<i${i < 3 ? ` class="h" style="--i:${i}"` : ''}></i>`).join('');
const BOTTLE = 'M17 2h14v13c0 7 13 11 13 25v52a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V40c0-14 13-18 13-25z';
document.querySelectorAll('.bots').forEach(b => {
  const n = +b.dataset.n;
  b.innerHTML = Array.from({length: Math.ceil(n)}, (_, i) => {
    const half = n - i < 1;
    return `<svg viewBox="0 0 48 102" style="--i:${i}">${half ? `<clipPath id="hf"><path d="M0 51h48v51H0z"/></clipPath><path d="${BOTTLE}" fill="none" stroke="#ff6a13" stroke-width="2.5"/>` : ''}<path d="${BOTTLE}" fill="#ff6a13"${half ? ' clip-path="url(#hf)"' : ''}/></svg>`;
  }).join('');
});
slides.forEach(s => {
  if (!('verb' in s.dataset)) return;
  const v = +s.dataset.verb;
  s.insertAdjacentHTML('beforeend', `<ol class="track">${VERBS.map((w, i) => `<li${i === v ? ' class="on" aria-current="step"' : ''}><span>${w}</span></li>`).join('')}</ol>`);
});

function count(el) {
  const end = +el.dataset.count, t0 = performance.now();
  const f = t => {
    const k = Math.min(1, Math.max(0, (t - t0) / 1300));
    el.textContent = (end * (1 - (1 - k) ** 4)).toFixed(2);
    if (k < 1 && slides[cur].contains(el)) requestAnimationFrame(f); else el.textContent = end;
  };
  requestAnimationFrame(f);
}
function swap(n) {
  slides.forEach((s, i) => {
    s.classList.toggle('on', i === n);
    const v = s.querySelector('video');
    if (!v) return;
    if (i === n) { v.currentTime = 0; if (!embed) v.play().catch(() => {}); }
    else { v.pause(); v.preload = i === n + 1 ? 'auto' : 'metadata'; }
  });
  const c = slides[n].querySelector('[data-count]');
  if (c && !embed && !calm) count(c);
  $('#pos').textContent = n + 1;
  const m = NOTES[n];
  $('#note').innerHTML = `<b>${m.who ? m.who + ': ' : ''}${m.cue}</b><br>${m.say}`;
}
function go(n, quick) {
  n = Math.max(0, Math.min(slides.length - 1, n));
  if (n === cur) return;
  const back = n < cur, first = cur < 0;
  root.dataset.t = slides[back ? cur : n].dataset.t;
  root.toggleAttribute('data-back', back);
  cur = n;
  if (running) running.skipTransition();
  if (first || quick || embed || !document.startViewTransition) swap(n);
  else {
    const t = running = document.startViewTransition(() => swap(n));
    t.ready.catch(() => {});
    t.finished.finally(() => { if (running === t) running = null; });
  }
  if (!embed) { try { history.replaceState(null, '', '#' + (n + 1)); } catch {} tell(); }
}
const next = () => go(cur + 1), prev = () => go(cur - 1);
const fromHash = () => go((parseInt(location.hash.slice(1)) || 1) - 1, true);

// หน้าจอผู้พูด
function tell(to = popup) { if (to && !to.closed) to.postMessage({deck: 'at', n: cur}, '*'); }
function present() {
  popup = window.open((document.body.dataset.presenter || 'presenter.html') + '#' + (cur + 1), 'presenter', 'width=1100,height=720');
  if (!popup) toggle('#note');
}
addEventListener('message', e => {
  if (!e.data || !e.data.deck || e.source === window) return;
  if (e.source.opener !== window && e.source !== popup) return;
  popup = e.source;
  if (e.data.deck === 'go') go(e.data.n);
  if (e.data.deck === 'black') toggle('#black');
  tell();
});

function toggle(s, on) { const e = $(s); e.hidden = on === undefined ? !e.hidden : !on; }
function full() { document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.().catch(() => {}); }
function list() {
  toggle('#list');
  if ($('#list').hidden) return;
  $('#list').innerHTML = NOTES.map((m, i) => `<button data-i="${i}"${i === cur ? ' class="on"' : ''}><b>${i + 1}</b>${m.name}${m.who ? `<i>${m.who}</i>` : ''}</button>`).join('');
  $('#list .on').focus();
}
if (!embed) {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, open = !$('#list').hidden;
    if (k === 'Escape') { toggle('#list', false); toggle('#black', false); return; }
    if (open || (e.target.tagName === 'BUTTON' && (k === 'Enter' || k === ' '))) return;
    if (/^\d$/.test(k)) { typed += k; clearTimeout(go.t); go.t = setTimeout(() => typed = '', 2000); return; }
    if (k === 'Enter' && typed) { go(typed - 1); typed = ''; return; }
    const act = {ArrowRight: next, ArrowDown: next, PageDown: next, ' ': next, Enter: next, ArrowLeft: prev, ArrowUp: prev, PageUp: prev, Backspace: prev,
      Home: () => go(0), End: () => go(main - 1)}[k] || {KeyF: full, KeyS: present, KeyN: () => toggle('#note'), KeyG: list, KeyB: () => toggle('#black'), Period: () => toggle('#black')}[e.code];
    if (act) { e.preventDefault(); act(); }
  });
  let lastWheel = 0, x0 = null, y0, moved = false;
  addEventListener('wheel', e => {
    if (e.target.closest('#list,#note') || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 12) return;
    const quiet = e.timeStamp - lastWheel > 250; lastWheel = e.timeStamp;
    if (quiet) (e.deltaY + e.deltaX > 0 ? next : prev)();
  }, {passive: true});
  $('#deck').addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  $('#deck').addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (e.target.closest('a') || e.button) return;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? next() : prev();
    if (Math.abs(dy) > 45) return dy < 0 ? next() : prev();
    e.clientX < innerWidth / 4 ? prev() : next();
  });
  $('#deck').addEventListener('dragstart', e => e.preventDefault());
  $('#black').onclick = () => toggle('#black', false);
  $('#list').onclick = e => { const b = e.target.closest('button'); toggle('#list', false); if (b) go(+b.dataset.i); };
  $('#b-prev').onclick = prev; $('#b-next').onclick = next; $('#b-list').onclick = list;
  $('#b-note').onclick = () => toggle('#note'); $('#b-pres').onclick = present; $('#b-full').onclick = full;
  const wake = () => {
    $('#ui').classList.add('show'); document.body.classList.remove('idle'); clearTimeout(idle);
    idle = setTimeout(() => { $('#ui').classList.remove('show'); document.body.classList.add('idle'); }, 2500);
  };
  ['pointermove', 'pointerdown'].forEach(t => addEventListener(t, wake));
  $('#ui').addEventListener('click', e => { if (e.detail) document.activeElement.blur(); });
  wake();
}
addEventListener('hashchange', fromHash);
fromHash();
}
