/* =====================================================================
   НАСТРОЙКИ — тут меняешь только этот блок
   Без хотя бы одного из способов ниже ты НЕ узнаешь ответ:
   сайт статический, своего сервера у него нет.
   ===================================================================== */
const CONFIG = {
  // Способ 1 (рекомендую): Telegram — ответ прилетит тебе в личку мгновенно.
  //   1) В Telegram открой @BotFather → /newbot → получи token
  //   2) Открой своего нового бота и нажми Start
  //   3) Свой chatId узнай у бота @userinfobot (число в поле Id)
  telegram: {
    token: '9280278493:AAHlun_o7NZajRAVvDMjt6wrehicZj8t14c',
    chatId: '1966750605',
  },

  // Способ 2: письмо на почту через web3forms.com
  //   Введи свою почту на сайте, ключ придёт на неё. Ключ можно светить публично.
  web3formsKey: '',

  // Что видит она после выбора
  messages: {
    yes: 'Спасибо, Сури. Ты сделала меня самым счастливым 💗 Я напишу тебе совсем скоро.',
    no:  'Спасибо, Сури, что ответила честно. Для меня это важно 🤍',
  },
};

/* ===================================================================== */

const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ?preview в адресе — ответ показывается, но тебе ничего не отправляется (для проверки вида)
const PREVIEW = new URLSearchParams(location.search).has('preview');

const body = document.body;
const mail = $('#mail');
const envelope = $('#envelope');
const thread = $('#thread');
const handle = $('#handle');
const letter = $('#letter');

/* ---------- сердечки на фоне ---------- */
(function makeHearts() {
  const box = $('#hearts');
  for (let i = 0; i < 18; i++) {
    const h = document.createElement('i');
    h.textContent = '♥';
    h.style.left = Math.random() * 100 + '%';
    h.style.fontSize = 12 + Math.random() * 22 + 'px';
    h.style.animationDuration = 9 + Math.random() * 10 + 's';
    h.style.animationDelay = -Math.random() * 18 + 's';
    box.appendChild(h);
  }
})();

/* ---------- нитка ---------- */
const BASE = 50;        // длина нитки в покое, px
const MAX = 120;        // насколько можно вытянуть, px
const THRESHOLD = 80;   // после какой длины письмо открывается

let dragging = false;
let startY = 0;
let pulled = 0;
let opened = false;

function setPull(p) {
  thread.style.setProperty('--len', BASE + p + 'px');
  envelope.style.setProperty('--tug', p / MAX);
}

handle.addEventListener('pointerdown', (e) => {
  if (opened) return;
  dragging = true;
  startY = e.clientY;
  pulled = 0;
  handle.setPointerCapture(e.pointerId);
  thread.classList.remove('snap');
  envelope.classList.add('tugging');
});

handle.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  pulled = Math.max(0, Math.min(MAX, e.clientY - startY));
  setPull(pulled);
  if (pulled >= THRESHOLD) {
    dragging = false;
    openEnvelope();
  }
});

function endDrag() {
  if (!dragging) return;
  dragging = false;
  if (pulled < 6) {
    autoPull();                 // просто тап — дёрнуть за неё самому
  } else {
    thread.classList.add('snap'); // не дотянула — нитка возвращается
    envelope.classList.remove('tugging');
    setPull(0);
  }
}
handle.addEventListener('pointerup', endDrag);
handle.addEventListener('pointercancel', endDrag);

// с клавиатуры (Enter / пробел)
handle.addEventListener('click', (e) => {
  if (e.detail === 0) autoPull();
});

function autoPull() {
  if (opened) return;
  thread.classList.add('snap');
  setPull(MAX);
  setTimeout(openEnvelope, 350);
}

/* ---------- открытие письма ---------- */
function openEnvelope() {
  if (opened) return;
  opened = true;
  envelope.classList.remove('tugging');
  envelope.classList.add('pulled');
  mail.classList.add('done');

  setTimeout(() => envelope.classList.add('open'), 250);   // откидывается клапан
  setTimeout(() => envelope.classList.add('rise'), 1000);  // письмо выезжает
  setTimeout(() => {                                       // письмо разворачивается
    body.classList.add('reading');
    letter.setAttribute('aria-hidden', 'false');
    setTimeout(startReveal, 700);
  }, 1900);
}

/* ---------- плавное появление абзацев при прокрутке ---------- */
function startReveal() {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en, i) => {
        if (!en.isIntersecting) return;
        en.target.style.transitionDelay = i * 0.2 + 's';
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    },
    { root: letter, threshold: 0.15 }
  );
  letter.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

/* ---------- выбор Да / Нет ---------- */
const choicesBox = $('#choices');
const inputs = [...choicesBox.querySelectorAll('input')];
const answerEl = $('#answer');
let answered = false;

inputs.forEach((inp) => {
  inp.addEventListener('click', (e) => {
    if (answered) { e.preventDefault(); return; }
    answered = true;

    inputs.forEach((o) => { if (o !== inp) o.disabled = true; });
    inp.closest('.choice').classList.add('picked');
    choicesBox.classList.add('locked');

    answerEl.textContent = CONFIG.messages[inp.value] || '';
    requestAnimationFrame(() => {
      answerEl.classList.add('show');
      answerEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    if (inp.value === 'yes') burst(inp.closest('.choice'));
    sendResult(inp.value);
  });
});

function burst(from) {
  const r = from.getBoundingClientRect();
  const emojis = ['💗', '💖', '💘', '❤️'];
  for (let i = 0; i < 28; i++) {
    const h = document.createElement('span');
    h.textContent = emojis[i % emojis.length];
    Object.assign(h.style, {
      position: 'fixed',
      left: r.left + r.width / 2 + 'px',
      top: r.top + r.height / 2 + 'px',
      fontSize: 16 + Math.random() * 20 + 'px',
      pointerEvents: 'none',
      zIndex: 50,
    });
    document.body.appendChild(h);
    const a = Math.random() * Math.PI * 2;
    const d = 80 + Math.random() * 180;
    h.animate(
      [
        { transform: 'translate(0,0) scale(.4)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 80}px) scale(1.2)`, opacity: 0 },
      ],
      { duration: 1400 + Math.random() * 800, easing: 'cubic-bezier(.2,.8,.3,1)' }
    ).onfinish = () => h.remove();
  }
}

/* ---------- отправка ответа тебе ---------- */
async function post(url, data, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) return true;
    } catch (_) { /* пробуем ещё раз */ }
    await sleep(1500 * (i + 1));
  }
  return false;
}

async function sendResult(value) {
  if (PREVIEW) { console.log('[preview] ответ не отправлен:', value); return; }

  const label = value === 'yes' ? 'ДА 💗' : 'НЕТ 💔';
  const text = `💌 Ответ на письмо: ${label}\n🕒 ${new Date().toLocaleString('ru-RU')}`;
  const jobs = [];

  const { token, chatId } = CONFIG.telegram;
  if (token && chatId) {
    jobs.push(post(`https://api.telegram.org/bot${token}/sendMessage`, { chat_id: chatId, text }));
  }
  if (CONFIG.web3formsKey) {
    jobs.push(post('https://api.web3forms.com/submit', {
      access_key: CONFIG.web3formsKey,
      subject: `💌 Ответ на письмо: ${label}`,
      from_name: 'Письмо',
      message: text,
    }));
  }

  if (!jobs.length) {
    console.warn('Ни Telegram, ни Web3Forms не настроены — ответ никуда не отправлен.');
    return;
  }
  await Promise.allSettled(jobs);
}
