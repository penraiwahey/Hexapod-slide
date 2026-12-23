{
const $ = s => document.getElementById(s), deck = window.opener;
const total = NOTES.filter(m => m.sec).length;
let n = 0, t0 = null;
const page = document.body.dataset.deck || 'index.html';
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function frame(el, i) {
  el.style.visibility = i < NOTES.length ? '' : 'hidden';
  if (i >= NOTES.length) return;
  if (!el.src) el.src = page + '?embed#' + (i + 1);
  else el.contentWindow.location.replace(new URL(page + '?embed#' + (i + 1), location.href));
}
function show(i) {
  n = Math.max(0, Math.min(NOTES.length - 1, i));
  if (n > 0 && t0 === null) t0 = Date.now();
  const m = NOTES[n], after = NOTES[n + 1];
  $('who').textContent = m.who ? 'ผู้พูด: ' + m.who + (after?.who && after.who !== m.who ? ' (สไลด์สุดท้าย ส่งต่อให้' + after.who + ')' : '') : '';
  $('cue').textContent = m.cue; $('say').textContent = m.say;
  $('n0').textContent = m.sec ? `${n + 1} จาก ${total} ${m.name}` : m.name;
  $('n1').textContent = after ? 'ถัดไป: ' + after.name : '';
  const due = NOTES.slice(0, n + 1).reduce((a, b) => a + b.sec, 0);
  $('plan').textContent = `ควรจบสไลด์นี้ที่ ${mmss(due)} จาก ${mmss(NOTES.reduce((a, b) => a + b.sec, 0))}`;
  frame($('f0'), n); frame($('f1'), n + 1);
  document.querySelector('main').scrollTop = 0;
  try { history.replaceState(null, '', '#' + (n + 1)); } catch {}
}
const linked = () => deck && !deck.closed;
const send = m => deck.postMessage(m, '*');
const go = i => { i = Math.max(0, Math.min(NOTES.length - 1, i)); linked() ? send({deck: 'go', n: i}) : show(i); };
addEventListener('message', e => { if (e.source === deck && e.data?.deck === 'at' && e.data.n !== n) show(e.data.n); });
addEventListener('keydown', e => {
  if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(n + 1); }
  if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(n - 1); }
  if (e.code === 'KeyB') $('black').click();
});
$('next').onclick = () => go(n + 1); $('prev').onclick = () => go(n - 1);
$('black').onclick = () => linked() && send({deck: 'black'}); $('black').hidden = !deck;
$('reset').onclick = () => { t0 = n ? Date.now() : null; };
setInterval(() => { $('time').textContent = mmss(t0 === null ? 0 : (Date.now() - t0) / 1000); }, 250);
show((parseInt(location.hash.slice(1)) || 1) - 1);
if (linked()) send({deck: 'hello'});
}
