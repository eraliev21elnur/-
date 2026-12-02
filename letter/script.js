const CONFIG = {
  telegram: { token: '9280278493:AAHlun_o7NZajRAVvDMjt6wrehicZj8t14c', chatId: '1966750605' },
  web3formsKey: '',
  messages: {
    yes: 'Спасибо, Сури. Ты сделала меня самым счастливым 💗 Я напишу тебе совсем скоро.',
    no: 'Спасибо, Сури, что ответила честно. Для меня это важно 🤍',
  },
};
const $ = (s) => document.querySelector(s);
const PREVIEW = new URLSearchParams(location.search).has('preview');
const body = document.body, mail = $('#mail'), envelope = $('#envelope'), thread = $('#thread'), handle = $('#handle'), letter = $('#letter');
(function () {
  const box = $('#hearts');
  for (let i = 0; i < 18; i++) {
    const h = document.createElement('i'); h.textContent = '♥';
    h.style.left = Math.random() * 100 + '%'; h.style.fontSize = 12 + Math.random() * 22 + 'px';
    h.style.animationDuration = 9 + Math.random() * 10 + 's'; h.style.animationDelay = -Math.random() * 18 + 's'; box.appendChild(h);
  }
})();
const BASE = 50, MAX = 120, THRESHOLD = 80;
let dragging = false, startY = 0, pulled = 0, opened = false;
function setPull(p) { thread.style.setProperty('--len', BASE + p + 'px'); envelope.style.setProperty('--tug', p / MAX); }
handle.addEventListener('pointerdown', (e) => {
  if (opened) return; dragging = true; startY = e.clientY; pulled = 0;
  handle.setPointerCapture(e.pointerId); thread.classList.remove('snap'); envelope.classList.add('tugging');
});
handle.addEventListener('pointermove', (e) => {
  if (!dragging) return; pulled = Math.max(0, Math.min(MAX, e.clientY - startY)); setPull(pulled);
  if (pulled >= THRESHOLD) { dragging = false; openEnvelope(); }
});
function endDrag() {
  if (!dragging) return; dragging = false;
  if (pulled < 6) autoPull();
  else { thread.classList.add('snap'); envelope.classList.remove('tugging'); setPull(0); }
}
handle.addEventListener('pointerup', endDrag); handle.addEventListener('pointercancel', endDrag);
handle.addEventListener('click', (e) => { if (e.detail === 0) autoPull(); });
function autoPull() { if (opened) return; thread.classList.add('snap'); setPull(MAX); setTimeout(openEnvelope, 350); }
function openEnvelope() {
  if (opened) return; opened = true; envelope.classList.remove('tugging'); envelope.classList.add('pulled'); mail.classList.add('done');
  setTimeout(() => envelope.classList.add('open'), 250); setTimeout(() => envelope.classList.add('rise'), 1000);
  setTimeout(() => { body.classList.add('reading'); letter.setAttribute('aria-hidden', 'false'); setTimeout(startReveal, 700); }, 1900);
}
function startReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en, i) => { if (!en.isIntersecting) return; en.target.style.transitionDelay = i * 0.2 + 's'; en.target.classList.add('in'); io.unobserve(en.target); });
  }, { root: letter, threshold: 0.15 });
  letter.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}
const choicesBox = $('#choices'), inputs = [...choicesBox.querySelectorAll('input')], answerEl = $('#answer');
let answered = false;
inputs.forEach((inp) => inp.addEventListener('click', (e) => {
  if (answered) { e.preventDefault(); return; } answered = true;
  inputs.forEach((o) => { if (o !== inp) o.disabled = true; });
  inp.closest('.choice').classList.add('picked'); choicesBox.classList.add('locked');
  answerEl.textContent = CONFIG.messages[inp.value] || '';
  requestAnimationFrame(() => { answerEl.classList.add('show'); answerEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  if (inp.value === 'yes') burst(inp.closest('.choice')); sendResult(inp.value);
}));
function burst(from) {
  const r = from.getBoundingClientRect(), emojis = ['💗', '💖', '💘', '❤️'];
  for (let i = 0; i < 28; i++) {
    const h = document.createElement('span'); h.textContent = emojis[i % emojis.length];
    Object.assign(h.style, { position: 'fixed', left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px', fontSize: 16 + Math.random() * 20 + 'px', pointerEvents: 'none', zIndex: 50 });
    document.body.appendChild(h); const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 180;
    h.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 80}px) scale(1.2)`, opacity: 0 }], { duration: 1400 + Math.random() * 800, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => h.remove();
  }
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function post(url, data, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) return true;
    } catch (_) {}
    await sleep(1500 * (i + 1));
  }
  return false;
}
async function sendResult(value) {
  if (PREVIEW) { console.log('[preview] ответ не отправлен:', value); return; }
  const label = value === 'yes' ? 'ДА 💗' : 'НЕТ 💔';
  const text = `💌 Ответ на письмо: ${label}\\n🕒 ${new Date().toLocaleString('ru-RU')}`;
  const { token, chatId } = CONFIG.telegram;
  if (!token || token === 'PASTE_BOT_TOKEN_HERE' || !chatId) {
    console.error('Telegram не настроен: добавь токен бота в CONFIG.telegram.token');
    return;
  }
  await post(`https://api.telegram.org/bot${token}/sendMessage`, { chat_id: chatId, text });
}
