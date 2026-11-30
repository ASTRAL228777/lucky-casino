/* ============================================================
   КАЗИНО УДАЧИ v6 — с защитой от мультивкладок
   ============================================================ */

/* ============================================================
   🛡️ ЗАЩИТА ОТ МУЛЬТИВКЛАДОК
   Не позволяет открыть игру в двух вкладках одновременно,
   чтобы не было конфликтов сохранения в localStorage.
   Использует нативный Web Locks API.
   ============================================================ */
(function multiTabGuard() {
  window.__casinoTabState = 'pending'; // 'pending' | 'active' | 'blocked'
  let active = false;
  let gameStarted = false;
  let overlay = null;

  function showBlocked() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'multi-tab-block';
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:999999',
      'background:#070b14',
      'background-image:radial-gradient(circle at 30% 20%,rgba(90,40,160,.4),transparent 50%),radial-gradient(circle at 70% 80%,rgba(10,80,120,.4),transparent 50%)',
      'display:flex', 'flex-direction:column', 'align-items:center', 'justify-content:center',
      'color:#e8ecf5', 'font-family:"Segoe UI",system-ui,sans-serif',
      'padding:24px', 'text-align:center'
    ].join(';');

    overlay.innerHTML = `
      <div style="font-size:88px;line-height:1;margin-bottom:20px;filter:drop-shadow(0 6px 24px rgba(0,0,0,.65))">🚫</div>
      <h1 style="font-size:26px;font-weight:800;margin:0 0 14px;letter-spacing:.4px">Игра уже открыта в другой вкладке</h1>
      <p style="color:#8a93a8;font-size:15px;max-width:500px;line-height:1.65;margin:0 0 10px">
        Чтобы избежать конфликтов сохранения прогресса,
        игра может работать только в одной вкладке одновременно.
      </p>
      <p style="color:#7ef7a8;font-size:14px;max-width:500px;line-height:1.6;margin:0 0 28px;font-weight:600">
        ✅ Эта вкладка разблокируется автоматически, как только вы закроете другую.
      </p>
      <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#4a5568;letter-spacing:.4px">
        <span style="display:inline-block;width:7px;height:7px;background:#16c784;border-radius:50%;animation:pulseDot 1.4s infinite"></span>
        Ожидание освобождения…
      </div>
      <style>@keyframes pulseDot{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.85)}}</style>
    `;
    document.body.appendChild(overlay);
  }

  function hideBlocked() {
    if (overlay) { overlay.remove(); overlay = null; }
  }

  function activateGame() {
    if (active) return;
    active = true;
    window.__casinoTabState = 'active';
    hideBlocked();
    if (!gameStarted) {
      gameStarted = true;
      document.dispatchEvent(new Event('casino-tab-activated'));
    }
  }

  if ('locks' in navigator && navigator.locks && typeof navigator.locks.request === 'function') {
    navigator.locks
      .request('casino-luck-singleton', { mode: 'exclusive', ifAvailable: true }, (lock) => {
        if (lock) {
          activateGame();
          return new Promise(() => {});
        }

        window.__casinoTabState = 'blocked';
        showBlocked();

        return navigator.locks
          .request('casino-luck-singleton', { mode: 'exclusive' }, () => {
            hideBlocked();
            active = false;
            window.__casinoTabState = 'pending';
            activateGame();
            return new Promise(() => {});
          });
      })
      .catch((e) => {
        console.warn('[casino] lock error, running without protection:', e);
        activateGame();
      });
  } else {
    console.warn('[casino] Web Locks API недоступен — многовалдковая защита отключена');
    activateGame();
  }
})();

/* ============================================================
   КОНСТАНТЫ
   ============================================================ */

const MAX_LUCK = 20;
const MAX_STEALTH = 3;
const CHEAT_UNLOCK_COST = 1500;
const BASE_CATCH_CHANCE = 0.35;
const STEALTH_REDUCTION = 0.05;
const CHEAT_COOLDOWN_MS = 50000;
const CHEAT_WIN_CHANCE = 0.8;
const SAVE_KEY = 'casino-luck-save-v5';

const CLICKER_TARGETS = 12;
const CLICKER_TIME = 12;
const CLICKER_LIFETIME = 900;
const CLICKER_MONEY_PER_HIT = 10;
const REACTION_WINDOW_MS = 1000;

const AFK_COIN_INTERVAL_MS = 3000;
const AFK_RAT_SPEAK_MS = 45000;
const RAT_CLICK_TIP_COOLDOWN_MS = 8000;

const defaultState = {
  money: 1000, luck: 0, bet: 100, muted: false, lang: 'ru',
  cheatUnlocked: false, stealth: 0,
  cheatCooldownUntil: 0,
  mgCooldowns: { clicker: 0, reaction: 0, math: 0 },
  hasRat: false,
  ratLastTip: 0,
};

let state = { ...defaultState };

function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch(e){} }
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      state = { ...defaultState, ...data };
      state.mgCooldowns = { ...defaultState.mgCooldowns, ...(data.mgCooldowns||{}) };
    }
  } catch(e){}
}

/* ---------------- СОВЕТЫ ПАСЮКА ---------------- */
const RAT_TIPS = {
  ru: [
    'В блэкджеке удваивай на 10 или 11 — так выгоднее',
    'Не ставь всё на красное. Зеро (0) не прощает',
    'Деньги кончились? Мини-игры помогут восстановиться',
    'Копи на удачу — она окупается во всех играх',
    'Слоты — самые нечестные. Не засиживайся там',
    'В AFK-лобби я сторожу твои деньги. Можно отойти',
    '7 в костях выпадает чаще всего. Но и платят x5',
    'Блэкджек платит 3:2 — это выгоднее обычной победы',
    'Жульничество опасно. Ставь мало — теряй мало',
    'Иногда лучше остановиться и отдохнуть. Не злись',
    'Скрытность снижает шанс быть пойманным. Полезно',
    'Крути слоты только когда на счету есть запас',
  ],
  en: [
    'Double on 10 or 11 in blackjack — more profitable',
    'Don\'t bet all on red. Zero (0) shows no mercy',
    'Out of money? Minigames help you recover',
    'Save up for luck — it pays off in all games',
    'Slots are the least honest. Don\'t get stuck there',
    'I guard your money in the AFK Lobby. Feel free to step away',
    'Seven is the most common dice sum. But pays x5',
    'Blackjack pays 3:2 — better than a normal win',
    'Cheating is risky. Bet small — lose small',
    'Sometimes it\'s better to stop and rest. Don\'t be mad',
    'Stealth reduces catch chance. It helps',
    'Spin slots only when you have money to spare',
  ],
};
function randomRatTip() {
  const arr = RAT_TIPS[state.lang] || RAT_TIPS.ru;
  return arr[Math.floor(Math.random() * arr.length)];
}

/* ---------------- I18N ---------------- */
const I18N = {
  ru: {
    logoHTML: 'КАЗИНО <span>УДАЧИ</span>',
    tagline: 'Почувствуй фортуну. Прокачай удачу. Сорви куш.',
    blackjackName: 'Блэкджек', blackjackDesc: 'Набери 21 и обыграй дилера',
    rouletteName: 'Рулетка', rouletteDesc: 'Угадай цвет, чётность или число',
    diceName: 'Кости', diceDesc: 'Больше, меньше или ровно 7',
    slotsName: 'Слоты', slotsDesc: 'Собери три одинаковых символа',
    shopBtn: '🛒 Магазин', mgBtn: '🎮 Мини-игры', afkBtn: '😴 AFK Лобби',
    back: '← Меню', backMG: '← Мини-игры',
    blackjackTitle: '🃏 Блэкджек', rouletteTitle: '🎡 Рулетка',
    diceTitle: '🎲 Кости', slotsTitle: '🎰 Слоты',
    shopTitle: '🛒 Магазин', mgTitle: '🎮 Мини-игры', afkTitle: '😴 AFK Лобби',
    dealer: 'Дилер', you: 'Вы', bet: 'Ставка',
    deal: 'Раздать', hit: 'Взять', stand: 'Хватит', double: 'Удвоить',
    red: '🔴 Красное', black: '⚫ Чёрное', even: 'Чётное', odd: 'Нечётное',
    recRed: 'Красное', recBlack: 'Чёрное', recEven: 'Чётное', recOdd: 'Нечётное',
    recUnder: 'Меньше 7', recSeven: 'Ровно 7', recOver: 'Больше 7',
    betNumber: 'Ставка на число (x36):', play: 'Играть',
    under7: 'Меньше 7', over7: 'Больше 7', seven: 'Ровно 7',
    spin: '🎰 Крутить', cheat: 'Жульничать',
    baseLuck: 'Базовая удача', baseLuckDesc: 'Улучшает шансы во всех играх',
    cheatTitle: 'Жульничество',
    cheatDesc: 'Подсказка лучшей ставки. 35% шанс быть пойманным. Перезарядка 50с',
    stealthTitle: 'Скрытность',
    stealthDesc: 'Снижает шанс быть пойманным на 5% за уровень',
    ratTitle: 'Пасюк',
    ratDesc: 'Серый компаньон. Стоит −1 💰, то есть вы получите +1 💰. Иногда даёт полезные советы.',
    ratBuyBtn: 'Забрать за −1 💰',
    ratOwned: '✅ Пасюк с вами',
    ratBought: '🐀 Пасюк теперь с вами! Кликните по нему',
    level: 'Уровень', bonus: 'Бонус', catchChance: 'Шанс быть пойманным',
    reset: 'Сбросить прогресс',
    caughtFine: '🚨 Вас поймали! Штраф: {amount} 💰',
    cheatNotUnlocked: 'Сначала купите «Жульничество» в магазине',
    cheatCooldown: 'Способность перезаряжается: {s}с',
    cheatBusy: 'Дождитесь окончания раунда',
    cheatUsedBJ: '🕵️ Следующая раздача — блэкджек!',
    cheatUsedRoulette: '🕵️ Ставьте на «{rec}» — 80% шанс выигрыша',
    cheatUsedDice: '🕵️ Ставьте на «{rec}» — 80% шанс выигрыша',
    cheatCancelled: '⚠️ Способность обнулена: ставка изменена',
    cheatActive: '✅ Активно',
    noMoney: 'Недостаточно средств. Попробуйте мини-игры или AFK-лобби!',
    notEnough: 'Недостаточно денег',
    maxLuck: '🌟 Максимальная удача!', maxStealth: '🌟 Максимальная скрытность!',
    boughtCheat: '✅ Жульничество разблокировано!',
    buyCheatBtn: 'Разблокировать за {cost} 💰',
    resetConfirm: 'Сбросить весь прогресс? Это действие необратимо.',
    resetDone: 'Прогресс сброшен',
    langChanged: 'Язык: {lang}',
    dealerBust: 'Дилер перебрал', playerBust: 'Перебор',
    bjWin: '🃏 БЛЭКДЖЕК!', push: 'Ничья', win: 'Победа!', lose: 'Увы',
    betReturned: 'Ставка возвращена', dealerBJ: 'Блэкджек у дилера',
    youWin: 'Вы выиграли {amount} 💰', youLose: 'Вы проиграли {amount} 💰',
    numberError: 'Введите число от 0 до 36',
    mgDesc: 'Здесь вы можете только заработать деньги — без риска их потерять.',
    clickerName: 'Клик-мания', clickerDesc: 'Успей кликнуть по 12 мишеням за 12 секунд',
    reactionName: 'Реакция', reactionDesc: '3 раунда. Кликни, когда круг станет зелёным — у тебя 1 секунда',
    mathName: 'Математика', mathDesc: 'Реши примеры за 20 секунд. Неверный ответ — минус 2 секунды',
    playBtn: 'Играть', startBtn: 'Начать', secSuffix: 'с', msSuffix: 'мс',
    cooldownMsg: 'Доступно через {s}с',
    clickerDone: '🎯 Попаданий: {hits}/{total}, заработано: {earned} 💰',
    reactionDone: '⚡ Лучшее время: {best}мс, заработано: {earned} 💰',
    reactionEarly: 'Слишком рано!', reactionSlow: 'Слишком медленно!',
    reactionFail: 'Ни одного успешного раунда :(',
    mathDone: '✅ Правильных: {correct}, заработано: {earned} 💰',
    tryAgain: 'Ещё раз',
    afkTimeLabel: 'В лобби', afkEarnedLabel: 'Заработано',
    afkNote: 'Монеты капают автоматически, пока вы здесь. Можно отойти — главное не закрывайте вкладку.',
    afkRate: '+1 💰 каждые 3 секунды',
    afkRatHint: '💡 Купите Пасюка в магазине за −1 💰 — тут будет веселее',
    afkPileMsg: '💰 Монеты копятся...',
    tipsTitle: '💡 Советы и правила',
    tipsBody: `
      <h3>🃏 Блэкджек</h3><p>Цель — набрать 21 или ближе к 21, чем дилер, не перебирая. Дилер добирает до 17. Блэкджек (туз + 10) платит 3:2. «Удвоить» выгодно на 10 и 11.</p>
      <h3>🎡 Рулетка</h3><p>Красное/чёрное и чёт/нечет платят 2:1, одно число — 36:1. Зеро (0) выигрывает только по ставке на число.</p>
      <h3>🎲 Кости</h3><p>Меньше 7 и больше 7 платят 2:1, ровно 7 — 5:1. Сумма 7 выпадает чаще всего.</p>
      <h3>🎰 Слоты</h3><p>Три одинаковых символа — выплата по таблице. Пара 7️⃣ или 🎰 даёт x2. Выигрыш редкий, не тратьте всё.</p>
      <h3>🎮 Мини-игры</h3><p>Здесь нельзя проиграть. Если деньги кончились — зайдите в мини-игры. У каждой игры перезарядка.</p>
      <h3>😴 AFK Лобби</h3><p>Зайдите сюда, если надо отойти. Монеты капают сами: +1 каждые 3 секунды. Главное — не закрывайте вкладку. Если у вас есть Пасюк, он будет рядом и иногда говорить.</p>
      <h3>🍀 Удача</h3><p>Каждый уровень базовой удачи повышает шансы во всех играх. Максимум — 20 уровней.</p>
      <h3>🐀 Пасюк</h3><p>Серый компаньон. Стоит −1 💰 (то есть вы получаете +1 💰). Кликайте по нему — иногда подсказывает что-то полезное. В AFK-лобби сидит рядом и болтает.</p>
      <h3>🤫 Жульничество</h3><p>Нажмите кнопку — сразу определяется, поймают вас или нет. Если нет — получите подсказку: блэкджек на следующую раздачу или выгодную ставку (80% успех) в рулетке/костях. Перезарядка 50 секунд. Смена ставки после применения обнуляет эффект и перезапускает перезарядку.</p>
    `,
  },
  en: {
    logoHTML: 'LUCKY <span>CASINO</span>',
    tagline: 'Feel the fortune. Level up your luck. Hit the jackpot.',
    blackjackName: 'Blackjack', blackjackDesc: 'Reach 21 and beat the dealer',
    rouletteName: 'Roulette', rouletteDesc: 'Guess color, parity or number',
    diceName: 'Dice', diceDesc: 'Higher, lower, or exactly 7',
    slotsName: 'Slots', slotsDesc: 'Match three identical symbols',
    shopBtn: '🛒 Shop', mgBtn: '🎮 Minigames', afkBtn: '😴 AFK Lobby',
    back: '← Menu', backMG: '← Minigames',
    blackjackTitle: '🃏 Blackjack', rouletteTitle: '🎡 Roulette',
    diceTitle: '🎲 Dice', slotsTitle: '🎰 Slots',
    shopTitle: '🛒 Shop', mgTitle: '🎮 Minigames', afkTitle: '😴 AFK Lobby',
    dealer: 'Dealer', you: 'You', bet: 'Bet',
    deal: 'Deal', hit: 'Hit', stand: 'Stand', double: 'Double',
    red: '🔴 Red', black: '⚫ Black', even: 'Even', odd: 'Odd',
    recRed: 'Red', recBlack: 'Black', recEven: 'Even', recOdd: 'Odd',
    recUnder: 'Under 7', recSeven: 'Exactly 7', recOver: 'Over 7',
    betNumber: 'Bet on number (x36):', play: 'Play',
    under7: 'Under 7', over7: 'Over 7', seven: 'Exactly 7',
    spin: '🎰 Spin', cheat: 'Cheat',
    baseLuck: 'Base Luck', baseLuckDesc: 'Improves odds in all games',
    cheatTitle: 'Cheating', cheatDesc: 'Best bet hint. 35% catch chance. 50s cooldown',
    stealthTitle: 'Stealth', stealthDesc: 'Reduces catch chance by 5% per level',
    ratTitle: 'Pasyuk',
    ratDesc: 'Gray companion. Costs −1 💰, meaning you get +1 💰. Sometimes gives useful advice.',
    ratBuyBtn: 'Take for −1 💰',
    ratOwned: '✅ Pasyuk is with you',
    ratBought: '🐀 Pasyuk is now with you! Click him',
    level: 'Level', bonus: 'Bonus', catchChance: 'Catch chance',
    reset: 'Reset progress',
    caughtFine: '🚨 You got caught! Fine: {amount} 💰',
    cheatNotUnlocked: 'Buy "Cheating" in the shop first',
    cheatCooldown: 'Ability on cooldown: {s}s',
    cheatBusy: 'Wait for the round to end',
    cheatUsedBJ: '🕵️ Next deal will be blackjack!',
    cheatUsedRoulette: '🕵️ Bet on "{rec}" — 80% win chance',
    cheatUsedDice: '🕵️ Bet on "{rec}" — 80% win chance',
    cheatCancelled: '⚠️ Ability nullified: bet changed',
    cheatActive: '✅ Active',
    noMoney: 'Not enough funds. Try minigames or AFK Lobby!',
    notEnough: 'Not enough money',
    maxLuck: '🌟 Maximum luck!', maxStealth: '🌟 Maximum stealth!',
    boughtCheat: '✅ Cheating unlocked!',
    buyCheatBtn: 'Unlock for {cost} 💰',
    resetConfirm: 'Reset all progress? This cannot be undone.',
    resetDone: 'Progress reset',
    langChanged: 'Language: {lang}',
    dealerBust: 'Dealer bust', playerBust: 'Bust',
    bjWin: '🃏 BLACKJACK!', push: 'Push', win: 'Win!', lose: 'Loss',
    betReturned: 'Bet returned', dealerBJ: 'Dealer blackjack',
    youWin: 'You won {amount} 💰', youLose: 'You lost {amount} 💰',
    numberError: 'Enter a number from 0 to 36',
    mgDesc: 'Here you can only earn money — no risk of losing it.',
    clickerName: 'Click Frenzy', clickerDesc: 'Hit 12 targets in 12 seconds',
    reactionName: 'Reaction', reactionDesc: '3 rounds. Click when circle turns green — you have 1 second',
    mathName: 'Math', mathDesc: 'Solve problems in 20 seconds. Wrong answer — minus 2 seconds',
    playBtn: 'Play', startBtn: 'Start', secSuffix: 's', msSuffix: 'ms',
    cooldownMsg: 'Available in {s}s',
    clickerDone: '🎯 Hits: {hits}/{total}, earned: {earned} 💰',
    reactionDone: '⚡ Best time: {best}ms, earned: {earned} 💰',
    reactionEarly: 'Too early!', reactionSlow: 'Too slow!',
    reactionFail: 'No successful rounds :(',
    mathDone: '✅ Correct: {correct}, earned: {earned} 💰',
    tryAgain: 'Play again',
    afkTimeLabel: 'In lobby', afkEarnedLabel: 'Earned',
    afkNote: 'Coins drip automatically while you\'re here. Feel free to step away — just don\'t close the tab.',
    afkRate: '+1 💰 every 3 seconds',
    afkRatHint: '💡 Buy Pasyuk in the shop for −1 💰 — it will be more fun here',
    afkPileMsg: '💰 Coins piling up...',
    tipsTitle: '💡 Tips & Rules',
    tipsBody: `
      <h3>🃏 Blackjack</h3><p>Reach 21 or get closer than the dealer without busting. Dealer hits until 17. Blackjack (ace + 10) pays 3:2. "Double" is good on 10 and 11.</p>
      <h3>🎡 Roulette</h3><p>Red/black and even/odd pay 2:1, single number — 36:1. Zero (0) wins only on number bets.</p>
      <h3>🎲 Dice</h3><p>Under 7 and over 7 pay 2:1, exactly 7 — 5:1. Sum 7 is most likely.</p>
      <h3>🎰 Slots</h3><p>Three matching symbols — payout per table. Pair of 7️⃣ or 🎰 gives x2. Wins are rare, don't spend it all.</p>
      <h3>🎮 Minigames</h3><p>You can't lose here. If out of money — play minigames. Each has a cooldown.</p>
      <h3>😴 AFK Lobby</h3><p>Go here if you need to step away. Coins drip automatically: +1 every 3 seconds. Just don't close the tab. If you have Pasyuk, he'll sit nearby and chat.</p>
      <h3>🍀 Luck</h3><p>Each level of base luck improves odds in all games. Max — 20 levels.</p>
      <h3>🐀 Pasyuk</h3><p>Gray companion. Costs −1 💰 (i.e., you get +1 💰). Click him — sometimes gives useful tips. In the AFK Lobby he sits nearby and chats.</p>
      <h3>🤫 Cheating</h3><p>Press the button — catch chance is rolled instantly. If not caught — get a hint: blackjack on next deal or a favorable bet (80% success) in roulette/dice. 50s cooldown. Changing bet after use nullifies the effect and restarts cooldown.</p>
    `,
  },
};

function t(key, vars = {}) {
  const dict = I18N[state.lang] || I18N.ru;
  let str = dict[key] || I18N.ru[key] || key;
  for (const k in vars) str = str.replace('{' + k + '}', vars[k]);
  return str;
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  $('#lang-label').textContent = state.lang.toUpperCase();
  updateShopUI();
  renderShopButtons();
  updateTipsBody();
  if (cheatEffect) showCheatHint();
  updateCheatButtons();
}

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const fmt = (n) => Math.floor(n).toLocaleString('ru-RU');

/* ---------------- ЗВУК ---------------- */
let actx = null;
function beep(freq, dur = 0.07, type = 'sine', vol = 0.05) {
  if (state.muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(); const g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, actx.currentTime);
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch(e){}
}
const sfxClick = () => beep(520, 0.04, 'square', 0.025);
const sfxCard  = () => beep(880, 0.035, 'triangle', 0.028);
const sfxWin   = () => { beep(660, 0.09); setTimeout(() => beep(880, 0.11), 90); setTimeout(() => beep(1180, 0.16), 190); };
const sfxLose  = () => { beep(280, 0.12, 'sawtooth', 0.04); setTimeout(() => beep(180, 0.18, 'sawtooth', 0.04), 110); };
const sfxRat   = () => { beep(920, 0.05, 'triangle', 0.028); setTimeout(() => beep(1150, 0.06, 'triangle', 0.025), 60); };

/* ---------------- HUD ---------------- */
function clampBet() {
  const max = Math.max(10, state.money);
  state.bet = Math.min(Math.max(10, state.bet), max);
}
function updateHUD() {
  $('#hud-money').textContent = fmt(state.money);
  $('#hud-luck').textContent = state.luck;
  clampBet();
  $$('.bet-display-val').forEach((el) => (el.textContent = fmt(state.bet)));
  updateShopUI();
  renderShopButtons();
  save();
}
function canBet() { return state.bet >= 10 && state.money >= state.bet; }

function floatText(text, cls) {
  const el = document.createElement('div');
  el.className = 'float-text ' + cls;
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}
function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

/* ---------------- УДАЧА ---------------- */
function luckFactor() { return state.luck / MAX_LUCK; }
function luckCost() { return Math.floor(100 * Math.pow(1.5, state.luck)); }
function stealthCost() { return Math.floor(500 * Math.pow(2, state.stealth)); }
function catchChance() { return Math.max(0.10, BASE_CATCH_CHANCE - state.stealth * STEALTH_REDUCTION); }

/* ============================================================
   ПАСЮК — КОМПАНЬОН
   ============================================================ */
function renderRatCompanion() {
  const el = $('#rat-companion');
  if (!el) return;
  if (state.hasRat) el.classList.remove('hidden');
  else el.classList.add('hidden');
}

function clickRat() {
  if (!state.hasRat) return;
  const el = $('#rat-companion');
  el.classList.remove('bounce');
  void el.offsetWidth;
  el.classList.add('bounce');
  sfxRat();
  const now = Date.now();
  if (now - (state.ratLastTip || 0) > RAT_CLICK_TIP_COOLDOWN_MS && Math.random() < 0.5) {
    state.ratLastTip = now;
    save();
    showRatBubble(randomRatTip());
  }
}

function showRatBubble(text) {
  const bubble = $('#rat-bubble');
  if (!bubble) return;
  bubble.textContent = text;
  bubble.classList.remove('hidden');
  clearTimeout(bubble._timeout);
  bubble._timeout = setTimeout(() => bubble.classList.add('hidden'), 5500);
}

function showAfkRatBubble(text) {
  const bubble = $('#afk-rat-bubble');
  if (!bubble) return;
  bubble.textContent = text;
  bubble.classList.remove('hidden');
  clearTimeout(bubble._timeout);
  bubble._timeout = setTimeout(() => bubble.classList.add('hidden'), 6000);
}

function buyRat() {
  if (state.hasRat) return;
  state.money += 1;
  state.hasRat = true;
  sfxWin();
  toast(t('ratBought'));
  renderRatCompanion();
  renderAfkRatState();
  updateHUD();
  setTimeout(() => showRatBubble(randomRatTip()), 800);
}

/* ============================================================
   AFK ЛОББИ
   ============================================================ */
const afkState = {
  active: false,
  sessionCoins: 0,
  sessionStart: 0,
  ticker: null,
  ratTicker: null,
  saveCounter: 0,
};

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return m + ':' + s;
}

function enterAFK() {
  if (afkState.active) return;
  afkState.active = true;
  afkState.sessionCoins = 0;
  afkState.sessionStart = Date.now();
  afkState.saveCounter = 0;
  updateAfkUI();
  renderAfkRatState();

  afkState.ticker = setInterval(() => {
    if (!afkState.active) return;
    const elapsed = Math.floor((Date.now() - afkState.sessionStart) / 1000);
    const expected = Math.floor((elapsed * 1000) / AFK_COIN_INTERVAL_MS);
    if (expected > afkState.sessionCoins) {
      const diff = expected - afkState.sessionCoins;
      state.money += diff;
      afkState.sessionCoins = expected;
      $('#hud-money').textContent = fmt(state.money);
      afkState.saveCounter += diff;
      if (afkState.saveCounter >= 5) { afkState.saveCounter = 0; save(); }
      if (afkState.sessionCoins % 10 === 0) {
        floatText('+' + afkState.sessionCoins + ' 💰', 'win');
        beep(880, 0.06, 'triangle', 0.03);
      }
    }
    $('#afk-time').textContent = formatTime(elapsed);
    $('#afk-earned').textContent = afkState.sessionCoins;
  }, 1000);

  afkState.ratTicker = setInterval(() => {
    if (!afkState.active || !state.hasRat) return;
    showAfkRatBubble(randomRatTip());
  }, AFK_RAT_SPEAK_MS);

  if (state.hasRat) setTimeout(() => {
    if (afkState.active) showAfkRatBubble(randomRatTip());
  }, 2500);
}

function leaveAFK() {
  if (!afkState.active) return;
  afkState.active = false;
  clearInterval(afkState.ticker);
  clearInterval(afkState.ratTicker);
  afkState.ticker = null;
  afkState.ratTicker = null;
  $('#afk-rat-bubble')?.classList.add('hidden');
  save();
}

function updateAfkUI() {
  const elapsed = Math.floor((Date.now() - afkState.sessionStart) / 1000);
  $('#afk-time').textContent = formatTime(elapsed);
  $('#afk-earned').textContent = afkState.sessionCoins;
}

function renderAfkRatState() {
  const ratEl = $('#afk-rat');
  const hintEl = $('#afk-rat-hint');
  if (!ratEl || !hintEl) return;
  ratEl.style.display = state.hasRat ? '' : 'none';
  hintEl.classList.toggle('hidden', state.hasRat);
}

/* ============================================================
   СИСТЕМА ЖУЛЬНИЧЕСТВА
   ============================================================ */
let cheatEffect = null;

function cheatCooldownLeft() { return Math.max(0, (state.cheatCooldownUntil || 0) - Date.now()); }

function hideAllCheatHints() {
  ['#bj-hint','#roulette-hint','#dice-hint'].forEach(id => {
    const el = $(id); if (el) el.classList.add('hidden');
  });
}

function recName(recType) {
  const map = { red:'recRed', black:'recBlack', even:'recEven', odd:'recOdd', under:'recUnder', seven:'recSeven', over:'recOver' };
  return t(map[recType] || recType);
}

function showCheatHint() {
  hideAllCheatHints();
  if (!cheatEffect) return;
  const g = cheatEffect.game;
  const id = g==='blackjack' ? '#bj-hint' : g==='roulette' ? '#roulette-hint' : g==='dice' ? '#dice-hint' : null;
  if (!id) return;
  const el = $(id);
  el.classList.remove('hidden');
  if (g === 'blackjack') el.textContent = t('cheatUsedBJ');
  else if (g === 'roulette') el.textContent = t('cheatUsedRoulette', { rec: recName(cheatEffect.recType) });
  else if (g === 'dice') el.textContent = t('cheatUsedDice', { rec: recName(cheatEffect.recType) });
}

function updateCheatButtons() {
  document.querySelectorAll('.cheat-toggle').forEach(btn => {
    const game = btn.dataset.cheatGame;
    btn.classList.remove('active','locked','cooldown');
    if (!state.cheatUnlocked) {
      btn.textContent = '🔒 ' + t('cheat');
      btn.disabled = true;
      btn.classList.add('locked');
      return;
    }
    if (cheatEffect && cheatEffect.game === game) {
      btn.textContent = t('cheatActive');
      btn.disabled = true;
      btn.classList.add('active');
      return;
    }
    const left = cheatCooldownLeft();
    if (left > 0) {
      btn.textContent = '⏳ ' + Math.ceil(left / 1000) + t('secSuffix');
      btn.disabled = true;
      btn.classList.add('cooldown');
      return;
    }
    let busy = false;
    if (game === 'blackjack') busy = bj.active;
    else if (game === 'roulette') busy = rouletteBusy;
    else if (game === 'dice') busy = diceBusy;
    btn.textContent = '🤫 ' + t('cheat');
    btn.disabled = busy;
  });
}

function useCheatAbility(game) {
  if (!state.cheatUnlocked) { toast(t('cheatNotUnlocked')); return; }
  const left = cheatCooldownLeft();
  if (left > 0) { toast(t('cheatCooldown', { s: Math.ceil(left / 1000) })); return; }
  if (cheatEffect) return;

  let busy = false;
  if (game === 'blackjack') busy = bj.active;
  else if (game === 'roulette') busy = rouletteBusy;
  else if (game === 'dice') busy = diceBusy;
  if (busy) { toast(t('cheatBusy')); return; }

  const caught = Math.random() < catchChance();
  state.cheatCooldownUntil = Date.now() + CHEAT_COOLDOWN_MS;
  save();

  if (caught) {
    const fine = Math.min(state.money, state.bet);
    state.money -= fine;
    updateHUD();
    if (fine > 0) floatText('−' + fmt(fine), 'lose');
    sfxLose();
    toast(t('caughtFine', { amount: fmt(fine) }));
    updateCheatButtons();
    return;
  }

  if (game === 'blackjack') cheatEffect = { game: 'blackjack' };
  else if (game === 'roulette') {
    const recs = ['red','black','even','odd'];
    cheatEffect = { game: 'roulette', recType: recs[Math.floor(Math.random()*4)] };
  } else if (game === 'dice') {
    const recs = ['under','seven','over'];
    cheatEffect = { game: 'dice', recType: recs[Math.floor(Math.random()*3)] };
  }
  sfxWin();
  showCheatHint();
  updateCheatButtons();
}

function cancelCheatEffect(restartCooldown = false) {
  if (!cheatEffect) return;
  cheatEffect = null;
  hideAllCheatHints();
  if (restartCooldown) {
    state.cheatCooldownUntil = Date.now() + CHEAT_COOLDOWN_MS;
    save();
  }
  updateCheatButtons();
}

function onBetChanged() {
  if (cheatEffect) {
    cancelCheatEffect(true);
    toast(t('cheatCancelled'));
  }
}

function consumeCheatEffect() {
  if (!cheatEffect) return;
  cheatEffect = null;
  hideAllCheatHints();
  updateCheatButtons();
}

/* ============================================================
   КУЛДАУНЫ МИНИ-ИГР
   ============================================================ */
const COOLDOWNS = { clicker: 90000, reaction: 120000, math: 150000 };
function isOnCooldown(game) { return (state.mgCooldowns[game] || 0) > Date.now(); }
function startCooldown(game) { state.mgCooldowns[game] = Date.now() + COOLDOWNS[game]; save(); }

function updateCooldowns() {
  for (const game of ['clicker','reaction','math']) {
    const el = $('#cooldown-' + game);
    if (!el) continue;
    const remaining = Math.ceil(((state.mgCooldowns[game]||0) - Date.now()) / 1000);
    const btn = document.querySelector(`[data-play="${game}"]`);
    if (remaining > 0) {
      el.textContent = '⏱ ' + t('cooldownMsg', { s: remaining });
      if (btn) btn.disabled = true;
    } else {
      el.textContent = '';
      if (btn) btn.disabled = false;
    }
  }
}

/* ============================================================
   НАВИГАЦИЯ
   ============================================================ */
let currentScreenId = 'menu';
function showScreen(id) {
  if (currentScreenId === 'afk' && id !== 'afk') leaveAFK();

  $$('.screen').forEach((s) => s.classList.remove('active'));
  const target = $('#' + id);
  if (target) target.classList.add('active');
  currentScreenId = id;

  if (id !== 'blackjack' && bj.active) { bj.active = false; setBjButtons(false); }

  if (cheatEffect) cancelCheatEffect(false);
  hideAllCheatHints();
  updateCheatButtons();

  const ratEl = $('#rat-companion');
  if (ratEl) {
    if (state.hasRat && id !== 'afk') ratEl.classList.remove('hidden');
    else ratEl.classList.add('hidden');
  }

  if (id === 'afk') {
    renderAfkRatState();
    setTimeout(enterAFK, 50);
  }

  sfxClick();
}

/* ============================================================
   БЛЭКДЖЕК
   ============================================================ */
const SUITS = ['♠','♥','♦','♣'];
const RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const randomSuit = () => SUITS[Math.floor(Math.random()*4)];
const bj = { deck: [], player: [], dealer: [], bet: 0, active: false, dealerHidden: true };

function makeDeck() {
  const deck = [];
  for (const s of SUITS) for (const r of RANKS) deck.push({ r, s });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function cardValue(c) {
  if (c.r === 'A') return 11;
  if (c.r === 'J' || c.r === 'Q' || c.r === 'K') return 10;
  return parseInt(c.r, 10);
}
function handValue(hand) {
  let total = 0, aces = 0;
  for (const c of hand) { total += cardValue(c); if (c.r === 'A') aces++; }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}
function drawPlayerCard() {
  const lf = luckFactor();
  if (lf > 0 && Math.random() < lf * 0.5) {
    const goodIdx = bj.deck.findIndex((c) => handValue([...bj.player, c]) <= 21 && cardValue(c) >= 7);
    if (goodIdx >= 0) return bj.deck.splice(goodIdx, 1)[0];
  }
  return bj.deck.pop();
}
function cardEl(card, hidden = false) {
  const el = document.createElement('div');
  el.className = 'card' + (hidden ? ' hidden' : '');
  if (!hidden) {
    if (card.s === '♥' || card.s === '♦') el.classList.add('red');
    el.innerHTML = `<span class="rank">${card.r}</span><span class="suit">${card.s}</span>`;
  }
  return el;
}
function renderBJ() {
  const pEl = $('#bj-player-cards'); const dEl = $('#bj-dealer-cards');
  bj.player.forEach((card, i) => {
    if (i >= pEl.children.length) { const el = cardEl(card); el.classList.add('deal-in'); pEl.appendChild(el); }
  });
  bj.dealer.forEach((card, i) => {
    const hidden = i === 1 && bj.dealerHidden;
    const existing = dEl.children[i];
    if (!existing) { const el = cardEl(card, hidden); el.classList.add('deal-in'); dEl.appendChild(el); }
    else if (!hidden && existing.classList.contains('hidden')) {
      const el = cardEl(card); el.classList.add('reveal-in'); dEl.replaceChild(el, existing);
    }
  });
}
function renderBJValues() {
  $('#bj-player-score').textContent = handValue(bj.player);
  if (bj.dealerHidden && bj.dealer.length > 1) {
    $('#bj-dealer-score').textContent = handValue([bj.dealer[0]]) + ' + ?';
  } else {
    $('#bj-dealer-score').textContent = handValue(bj.dealer);
  }
}
function setBjButtons(playing) {
  $('#bj-deal').disabled = playing;
  $('#bj-hit').disabled = !playing;
  $('#bj-stand').disabled = !playing;
  $('#bj-double').disabled = !playing || bj.player.length !== 2 || state.money < bj.bet;
  updateCheatButtons();
}
function bjMsg(text, cls = '') {
  const el = $('#bj-message'); el.textContent = text; el.className = 'message ' + cls;
}
function bjStart() {
  if (bj.active) return;
  if (!canBet()) { toast(t('noMoney')); return; }

  const useBJ = cheatEffect && cheatEffect.game === 'blackjack';

  state.money -= state.bet;
  bj.bet = state.bet;
  bj.deck = makeDeck();
  bj.active = true;
  bj.dealerHidden = true;
  $('#bj-player-cards').innerHTML = '';
  $('#bj-dealer-cards').innerHTML = '';

  if (useBJ) {
    bj.player = [{ r:'A', s: randomSuit() }, { r:'K', s: randomSuit() }];
    bj.dealer = [{ r:'7', s: randomSuit() }, { r:'9', s: randomSuit() }];
    consumeCheatEffect();
    bjMsg(t('cheatUsedBJ'));
  } else {
    bj.player = [drawPlayerCard(), drawPlayerCard()];
    bj.dealer = [bj.deck.pop(), bj.deck.pop()];
    bjMsg('');
  }
  updateHUD();
  renderBJ(); renderBJValues(); setBjButtons(true); sfxCard();

  if (handValue(bj.player) === 21) setTimeout(bjStand, 550);
}
function bjHit() {
  if (!bj.active) return;
  bj.player.push(drawPlayerCard());
  renderBJ(); renderBJValues(); sfxCard(); setBjButtons(true);
  if (handValue(bj.player) > 21) setTimeout(bjResolve, 450);
}
function bjStand() {
  if (!bj.active) return;
  bj.dealerHidden = false;
  renderBJ(); renderBJValues(); sfxCard(); setBjButtons(false);
  $('#bj-hit').disabled = true; $('#bj-stand').disabled = true; $('#bj-double').disabled = true;
  const drawDealer = () => {
    if (handValue(bj.dealer) < 17) {
      bj.dealer.push(bj.deck.pop());
      renderBJ(); renderBJValues(); sfxCard();
      setTimeout(drawDealer, 620);
    } else setTimeout(bjResolve, 480);
  };
  setTimeout(drawDealer, 620);
}
function bjDouble() {
  if (!bj.active || bj.player.length !== 2 || state.money < bj.bet) return;
  state.money -= bj.bet; bj.bet *= 2; updateHUD();
  bj.player.push(drawPlayerCard());
  renderBJ(); renderBJValues();
  if (handValue(bj.player) > 21) setTimeout(bjResolve, 600);
  else setTimeout(bjStand, 650);
}
function bjResolve() {
  if (!bj.active) return;
  bj.active = false;
  bj.dealerHidden = false;
  renderBJ(); renderBJValues(); setBjButtons(false);
  const pv = handValue(bj.player); const dv = handValue(bj.dealer);
  const playerBJ = bj.player.length === 2 && pv === 21;
  const dealerBJ = bj.dealer.length === 2 && dv === 21;
  let payout = 0, text = '', cls = '';
  if (pv > 21) { text = `${t('playerBust')} (${pv}) — −${fmt(bj.bet)} 💰`; cls = 'msg-lose'; }
  else if (playerBJ && dealerBJ) { payout = bj.bet; text = `${t('push')} — ${t('betReturned')}`; cls = 'msg-push'; }
  else if (playerBJ) { payout = Math.floor(bj.bet * 2.5); text = `${t('bjWin')} +${fmt(payout - bj.bet)} 💰`; cls = 'msg-win'; }
  else if (dealerBJ) { text = `${t('dealerBJ')} — −${fmt(bj.bet)} 💰`; cls = 'msg-lose'; }
  else if (dv > 21) { payout = bj.bet * 2; text = `${t('dealerBust')} (${dv})! +${fmt(bj.bet)} 💰`; cls = 'msg-win'; }
  else if (pv > dv) { payout = bj.bet * 2; text = `${pv} vs ${dv} — ${t('win')} +${fmt(bj.bet)} 💰`; cls = 'msg-win'; }
  else if (pv < dv) { text = `${pv} vs ${dv} — ${t('lose')} −${fmt(bj.bet)} 💰`; cls = 'msg-lose'; }
  else { payout = bj.bet; text = `${t('push')} (${pv})`; cls = 'msg-push'; }
  if (payout > 0) state.money += payout;
  if (cls === 'msg-win') { sfxWin(); floatText('+' + fmt(payout - bj.bet), 'win'); }
  else if (cls === 'msg-lose') { sfxLose(); floatText('−' + fmt(bj.bet), 'lose'); }
  bjMsg(text, cls);
  updateHUD();
}

/* ============================================================
   РУЛЕТКА
   ============================================================ */
const RED_NUMBERS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
let rouletteBusy = false;
function rouletteColor(n) { return n === 0 ? 'green' : (RED_NUMBERS.has(n) ? 'red' : 'black'); }
function checkRouletteWin(type, n, num) {
  if (n === 0 && type !== 'number') return false;
  switch (type) {
    case 'red': return RED_NUMBERS.has(n);
    case 'black': return !RED_NUMBERS.has(n);
    case 'even': return n !== 0 && n % 2 === 0;
    case 'odd': return n % 2 === 1;
    case 'number': return n === num;
  }
  return false;
}
function winningNumbers(type, num) {
  const out = [];
  for (let n = 0; n <= 36; n++) if (checkRouletteWin(type, n, num)) out.push(n);
  return out;
}
function losingNumbers(type, num) {
  const out = [];
  for (let n = 0; n <= 36; n++) if (!checkRouletteWin(type, n, num)) out.push(n);
  return out;
}
function randomWinningTarget(type, num) {
  const arr = winningNumbers(type, num);
  return arr.length ? arr[Math.floor(Math.random()*arr.length)] : 0;
}
function randomLosingTarget(type, num) {
  const arr = losingNumbers(type, num);
  return arr.length ? arr[Math.floor(Math.random()*arr.length)] : 0;
}
function setRouletteButtons(enabled) {
  $$('[data-rbet]').forEach((b) => (b.disabled = !enabled));
  $('#roulette-number-bet').disabled = !enabled;
}
function rollRouletteWithLuck(type, num) {
  const lf = luckFactor();
  let n = Math.floor(Math.random()*37);
  if (!checkRouletteWin(type, n, num) && Math.random() < lf * 0.5) {
    const wn = winningNumbers(type, num);
    if (wn.length) n = wn[Math.floor(Math.random()*wn.length)];
  }
  return n;
}
function roulettePlay(type, num) {
  if (rouletteBusy) return;
  if (!canBet()) { toast(t('noMoney')); return; }
  const bet = state.bet;
  const resultEl = $('#roulette-result');
  const numEl = $('#roulette-number');
  state.money -= bet; updateHUD();
  rouletteBusy = true;
  setRouletteButtons(false); updateCheatButtons();
  resultEl.textContent = ''; resultEl.className = 'message';

  const hinted = cheatEffect && cheatEffect.game === 'roulette' && cheatEffect.recType === type;
  let target;
  if (hinted) {
    const winRoll = Math.random() < CHEAT_WIN_CHANCE;
    target = winRoll ? randomWinningTarget(type, num) : randomLosingTarget(type, num);
    consumeCheatEffect();
  } else {
    target = rollRouletteWithLuck(type, num);
  }
  const win = checkRouletteWin(type, target, num);

  let ticks = 0;
  const totalTicks = 26;
  const interval = setInterval(() => {
    ticks++;
    const n = Math.floor(Math.random()*37);
    numEl.textContent = n;
    numEl.className = 'roulette-number ' + rouletteColor(n);
    beep(420 + ticks * 14, 0.02, 'square', 0.018);
    if (ticks >= totalTicks) {
      clearInterval(interval);
      numEl.textContent = target;
      numEl.className = 'roulette-number ' + rouletteColor(target);
      settleRoulette(type, num, target, bet, win);
    }
  }, 55);
}
function settleRoulette(type, num, target, bet, win) {
  let payout = 0;
  if (win) {
    payout = type === 'number' ? bet * 36 : bet * 2;
    state.money += payout;
    sfxWin(); floatText('+' + fmt(payout - bet), 'win');
  } else { sfxLose(); floatText('−' + fmt(bet), 'lose'); }
  const names = { red: t('red'), black: t('black'), even: t('even'), odd: t('odd'), number: '#' + num };
  const res = $('#roulette-result');
  if (win) {
    res.textContent = `✅ ${names[type]} — ${t('youWin', { amount: fmt(payout) })}`;
    res.className = 'message msg-win';
  } else {
    const colName = rouletteColor(target);
    res.textContent = `❌ ${target} (${colName}) — ${t('youLose', { amount: fmt(bet) })}`;
    res.className = 'message msg-lose';
  }
  updateHUD();
  rouletteBusy = false;
  setRouletteButtons(true); updateCheatButtons();
}

/* ============================================================
   КОСТИ
   ============================================================ */
const PIP_POS = { 1:[5], 2:[1,9], 3:[1,5,9], 4:[1,3,7,9], 5:[1,3,5,7,9], 6:[1,3,4,6,7,9] };
let diceBusy = false;
function setDie(el, n) {
  el.innerHTML = '';
  const on = PIP_POS[n];
  for (let i = 1; i <= 9; i++) {
    const p = document.createElement('span');
    p.className = 'pip' + (on.includes(i) ? ' on' : '');
    el.appendChild(p);
  }
}
function checkDiceWin(type, sum) {
  if (type === 'over') return sum > 7;
  if (type === 'under') return sum < 7;
  if (type === 'seven') return sum === 7;
  return false;
}
function setDiceButtons(enabled) { $$('[data-dbet]').forEach((b) => (b.disabled = !enabled)); }
function rollDiceWithLuck(type) {
  const lf = luckFactor();
  let d1 = 1 + Math.floor(Math.random()*6);
  let d2 = 1 + Math.floor(Math.random()*6);
  if (!checkDiceWin(type, d1 + d2) && Math.random() < lf * 0.5) {
    const combos = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (checkDiceWin(type, a+b)) combos.push([a,b]);
    if (combos.length) [d1,d2] = combos[Math.floor(Math.random()*combos.length)];
  }
  return [d1,d2];
}
function randomDiceWinning(type) {
  const combos = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (checkDiceWin(type, a+b)) combos.push([a,b]);
  if (combos.length) return combos[Math.floor(Math.random()*combos.length)];
  return [1,1];
}
function randomDiceLosing(type) {
  const combos = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (!checkDiceWin(type, a+b)) combos.push([a,b]);
  if (combos.length) return combos[Math.floor(Math.random()*combos.length)];
  return [1,1];
}
function animateDice(f1, f2, cb) {
  const e1 = $('#die-1'), e2 = $('#die-2');
  let ticks = 0;
  const tId = setInterval(() => {
    ticks++;
    setDie(e1, 1 + Math.floor(Math.random()*6));
    setDie(e2, 1 + Math.floor(Math.random()*6));
    beep(280 + Math.random()*220, 0.02, 'square', 0.018);
    if (ticks >= 15) {
      clearInterval(tId);
      setDie(e1, f1); setDie(e2, f2);
      e1.classList.add('settle'); e2.classList.add('settle');
      setTimeout(() => { e1.classList.remove('settle'); e2.classList.remove('settle'); }, 420);
      cb();
    }
  }, 62);
}
function dicePlay(type) {
  if (diceBusy) return;
  if (!canBet()) { toast(t('noMoney')); return; }
  const bet = state.bet;
  const res = $('#dice-result');
  state.money -= bet; updateHUD();
  diceBusy = true;
  setDiceButtons(false); updateCheatButtons();
  res.textContent = ''; res.className = 'message big';

  const hinted = cheatEffect && cheatEffect.game === 'dice' && cheatEffect.recType === type;
  let d1, d2;
  if (hinted) {
    const winRoll = Math.random() < CHEAT_WIN_CHANCE;
    [d1,d2] = winRoll ? randomDiceWinning(type) : randomDiceLosing(type);
    consumeCheatEffect();
  } else {
    [d1,d2] = rollDiceWithLuck(type);
  }
  const sum = d1 + d2;
  const win = checkDiceWin(type, sum);

  animateDice(d1, d2, () => {
    let payout = 0;
    if (win) {
      payout = type === 'seven' ? bet * 5 : bet * 2;
      state.money += payout;
      sfxWin(); floatText('+' + fmt(payout - bet), 'win');
      res.textContent = `🎲 ${d1} + ${d2} = ${sum} — ${t('youWin', { amount: fmt(payout) })}`;
      res.className = 'message big msg-win';
    } else {
      sfxLose(); floatText('−' + fmt(bet), 'lose');
      res.textContent = `🎲 ${d1} + ${d2} = ${sum} — ${t('youLose', { amount: fmt(bet) })}`;
      res.className = 'message big msg-lose';
    }
    updateHUD();
    diceBusy = false;
    setDiceButtons(true); updateCheatButtons();
  });
}

/* ============================================================
   СЛОТЫ
   ============================================================ */
const SLOT_SYMBOLS = ['🍋','🍒','🔔','⭐','💎','7️⃣','🎰'];
const SLOT_PAYOUTS = { '🍋':5, '🍒':6, '🔔':8, '⭐':12, '💎':20, '7️⃣':35, '🎰':60 };
const PAIR_SYMBOLS = new Set(['7️⃣','🎰']);
let slotsBusy = false;
const randSym = () => SLOT_SYMBOLS[Math.floor(Math.random()*SLOT_SYMBOLS.length)];
function slotMultiplier(reels) {
  const [a,b,c] = reels;
  if (a === b && b === c) return SLOT_PAYOUTS[a];
  if ((a === b || b === c || a === c) && PAIR_SYMBOLS.has(a===b?a:b===c?b:a)) return 2;
  return 0;
}
function applySlotsLuck(reels) {
  const lf = luckFactor();
  if (slotMultiplier(reels) > 0) return reels;
  if (lf > 0 && Math.random() < lf * 0.25) {
    const topSym = PAIR_SYMBOLS.has(reels[0]) ? reels[0] : '🎰';
    const which = Math.floor(Math.random()*3);
    const fromWhich = (which + 1 + Math.floor(Math.random()*2)) % 3;
    reels[which] = reels[fromWhich];
    if (!PAIR_SYMBOLS.has(reels[which])) { reels[which] = topSym; reels[fromWhich] = topSym; }
  }
  return reels;
}
function spinReel(el, duration, finalSymbol) {
  return new Promise((resolve) => {
    const interval = setInterval(() => {
      el.textContent = randSym(); el.classList.add('blur');
    }, 60);
    setTimeout(() => {
      clearInterval(interval);
      el.textContent = finalSymbol;
      el.classList.remove('blur'); el.classList.add('pop');
      setTimeout(() => el.classList.remove('pop'), 340);
      beep(700, 0.05, 'triangle', 0.03);
      resolve();
    }, duration);
  });
}
async function slotsPlay() {
  if (slotsBusy) return;
  if (!canBet()) { toast(t('noMoney')); return; }
  const bet = state.bet;
  state.money -= bet; updateHUD();
  slotsBusy = true;
  $('#slots-spin').disabled = true;
  const res = $('#slots-result');
  res.textContent = ''; res.className = 'message big';
  let reels = [randSym(), randSym(), randSym()];
  reels = applySlotsLuck(reels);
  const mult = slotMultiplier(reels);
  await Promise.all([
    spinReel($('#reel-0'), 700, reels[0]),
    spinReel($('#reel-1'), 1150, reels[1]),
    spinReel($('#reel-2'), 1600, reels[2]),
  ]);
  if (mult > 0) {
    const payout = bet * mult;
    state.money += payout;
    sfxWin(); floatText('+' + fmt(payout - bet), 'win');
    res.textContent = `✨ x${mult} → ${t('youWin', { amount: fmt(payout) })}`;
    res.className = 'message big msg-win';
  } else {
    sfxLose(); floatText('−' + fmt(bet), 'lose');
    res.textContent = `— ${t('youLose', { amount: fmt(bet) })}`;
    res.className = 'message big msg-lose';
  }
  updateHUD();
  slotsBusy = false;
  $('#slots-spin').disabled = false;
}

/* ============================================================
   МИНИ-ИГРА: КЛИКЕР
   ============================================================ */
let clickerActive = false;
let clickerHits = 0;
let clickerTimeLeft = CLICKER_TIME;
let clickerTimer = null;

function startClicker() {
  if (clickerActive) return;
  if (isOnCooldown('clicker')) { toast(t('cooldownMsg', { s: Math.ceil((state.mgCooldowns.clicker - Date.now())/1000) })); return; }
  clickerActive = true;
  clickerHits = 0;
  clickerTimeLeft = CLICKER_TIME;
  updateClickerUI();
  const area = $('#clicker-area');
  area.innerHTML = '';
  $('#clicker-result').textContent = '';
  $('#clicker-result').className = 'message big';
  spawnTarget();
  clickerTimer = setInterval(() => {
    clickerTimeLeft--;
    updateClickerUI();
    if (clickerTimeLeft <= 0) endClicker();
  }, 1000);
}
function updateClickerUI() {
  $('#clicker-time').textContent = Math.max(0, clickerTimeLeft);
  $('#clicker-hits').textContent = clickerHits;
  $('#clicker-earned').textContent = clickerHits * CLICKER_MONEY_PER_HIT;
}
function spawnTarget() {
  if (!clickerActive || clickerHits >= CLICKER_TARGETS) return;
  const area = $('#clicker-area');
  area.querySelectorAll('.target').forEach((t) => t.remove());
  const t = document.createElement('button');
  t.className = 'target';
  t.textContent = '🎯';
  t.style.left = (Math.random()*82 + 8) + '%';
  t.style.top = (Math.random()*72 + 12) + '%';
  t.addEventListener('click', () => {
    if (!clickerActive) return;
    clickerHits++;
    updateClickerUI();
    sfxClick();
    if (t.parentNode) t.remove();
    if (clickerHits >= CLICKER_TARGETS) endClicker();
    else spawnTarget();
  });
  area.appendChild(t);
  setTimeout(() => {
    if (t.parentNode && clickerActive) {
      t.remove();
      if (clickerHits < CLICKER_TARGETS) spawnTarget();
    }
  }, CLICKER_LIFETIME);
}
function endClicker() {
  if (!clickerActive) return;
  clickerActive = false;
  if (clickerTimer) clearInterval(clickerTimer);
  $('#clicker-area').querySelectorAll('.target').forEach(t => t.remove());
  const earned = clickerHits * CLICKER_MONEY_PER_HIT;
  if (earned > 0) { state.money += earned; sfxWin(); floatText('+' + fmt(earned), 'win'); }
  startCooldown('clicker');
  updateHUD(); updateCooldowns();
  const area = $('#clicker-area');
  area.innerHTML = `<button class="btn btn-primary btn-big" id="clicker-retry">${t('tryAgain')}</button>`;
  $('#clicker-retry').addEventListener('click', startClicker);
  const res = $('#clicker-result');
  res.textContent = t('clickerDone', { hits: clickerHits, total: CLICKER_TARGETS, earned: fmt(earned) });
  res.className = 'message big ' + (earned > 0 ? 'msg-win' : 'msg-lose');
}

/* ============================================================
   МИНИ-ИГРА: РЕАКЦИЯ
   ============================================================ */
let reactionState = 'idle';
let reactionRound = 0;
let reactionBest = Infinity;
let reactionSuccesses = 0;
let reactionTimer = null;
let reactionWindowTimer = null;
let reactionStartTime = 0;

function startReaction() {
  if (reactionState !== 'idle') return;
  if (isOnCooldown('reaction')) { toast(t('cooldownMsg', { s: Math.ceil((state.mgCooldowns.reaction - Date.now())/1000) })); return; }
  reactionRound = 0;
  reactionBest = Infinity;
  reactionSuccesses = 0;
  updateReactionUI();
  $('#reaction-result').textContent = '';
  $('#reaction-result').className = 'message big';
  nextReactionRound();
}
function updateReactionUI() {
  $('#reaction-round').textContent = reactionRound;
  $('#reaction-best').textContent = reactionBest === Infinity ? '—' : reactionBest;
}
function nextReactionRound() {
  if (reactionRound >= 3) { endReaction(); return; }
  reactionRound++;
  updateReactionUI();
  const area = $('#reaction-area');
  area.innerHTML = '';
  const circle = document.createElement('div');
  circle.className = 'reaction-circle waiting';
  area.appendChild(circle);
  reactionState = 'waiting';
  circle.addEventListener('click', onReactionClick);
  reactionTimer = setTimeout(turnGreen, 1200 + Math.random()*2800);
}
function onReactionClick() {
  if (reactionState === 'waiting') failReactionRound('reactionEarly');
  else if (reactionState === 'ready') successReactionRound();
}
function turnGreen() {
  if (reactionState !== 'waiting') return;
  reactionState = 'ready';
  const circle = $('.reaction-circle');
  if (!circle) return;
  circle.classList.remove('waiting');
  circle.classList.add('ready');
  circle.textContent = '!';
  reactionStartTime = Date.now();
  reactionWindowTimer = setTimeout(() => {
    if (reactionState === 'ready') failReactionRound('reactionSlow');
  }, REACTION_WINDOW_MS);
}
function successReactionRound() {
  if (reactionState !== 'ready') return;
  reactionState = 'done';
  clearTimeout(reactionWindowTimer);
  const rt = Date.now() - reactionStartTime;
  if (rt < reactionBest) reactionBest = rt;
  reactionSuccesses++;
  updateReactionUI();
  sfxClick();
  const circle = $('.reaction-circle');
  if (circle) { circle.className = 'reaction-circle ready'; circle.textContent = rt; }
  setTimeout(() => {
    if (reactionRound >= 3) endReaction();
    else nextReactionRound();
  }, 700);
}
function failReactionRound(msgKey) {
  if (reactionState === 'done' || reactionState === 'idle') return;
  reactionState = 'done';
  clearTimeout(reactionTimer);
  clearTimeout(reactionWindowTimer);
  beep(180, 0.15, 'sawtooth', 0.05);
  const circle = $('.reaction-circle');
  if (circle) { circle.className = 'reaction-circle waiting'; circle.textContent = '✗'; }
  const res = $('#reaction-result');
  res.textContent = t(msgKey);
  res.className = 'message big msg-lose';
  setTimeout(() => {
    res.textContent = ''; res.className = 'message big';
    if (reactionRound >= 3) endReaction();
    else nextReactionRound();
  }, 900);
}
function endReaction() {
  reactionState = 'idle';
  clearTimeout(reactionTimer);
  clearTimeout(reactionWindowTimer);
  let earned = 0;
  if (reactionSuccesses > 0) {
    if (reactionBest < 200) earned = 150;
    else if (reactionBest < 300) earned = 100;
    else if (reactionBest < 500) earned = 50;
    else earned = 25;
  }
  if (earned > 0) { state.money += earned; sfxWin(); floatText('+' + fmt(earned), 'win'); }
  else sfxLose();
  startCooldown('reaction');
  updateHUD(); updateCooldowns();
  const area = $('#reaction-area');
  area.innerHTML = `<button class="btn btn-primary btn-big" id="reaction-retry">${t('tryAgain')}</button>`;
  $('#reaction-retry').addEventListener('click', startReaction);
  const res = $('#reaction-result');
  if (earned > 0) {
    res.textContent = t('reactionDone', { best: reactionBest, earned: fmt(earned) });
    res.className = 'message big msg-win';
  } else {
    res.textContent = t('reactionFail');
    res.className = 'message big msg-lose';
  }
}

/* ============================================================
   МИНИ-ИГРА: МАТЕМАТИКА
   ============================================================ */
let mathActive = false;
let mathCorrect = 0;
let mathTimeLeft = 20;
let mathTimer = null;

function startMath() {
  if (mathActive) return;
  if (isOnCooldown('math')) { toast(t('cooldownMsg', { s: Math.ceil((state.mgCooldowns.math - Date.now())/1000) })); return; }
  mathActive = true;
  mathCorrect = 0;
  mathTimeLeft = 20;
  updateMathUI();
  $('#math-result').textContent = '';
  $('#math-result').className = 'message big';
  nextMathQuestion();
  mathTimer = setInterval(() => {
    mathTimeLeft--;
    updateMathUI();
    if (mathTimeLeft <= 0) endMath();
  }, 1000);
}
function updateMathUI() {
  $('#math-time').textContent = Math.max(0, mathTimeLeft);
  $('#math-correct').textContent = mathCorrect;
  $('#math-earned').textContent = mathCorrect * 20;
}
function nextMathQuestion() {
  if (!mathActive) return;
  const a = Math.floor(Math.random()*20) + 2;
  const b = Math.floor(Math.random()*15) + 2;
  const ops = ['+','-','×'];
  const op = ops[Math.floor(Math.random()*ops.length)];
  let question, answer;
  if (op === '+') { question = `${a} + ${b}`; answer = a + b; }
  else if (op === '-') { const [x,y] = a>=b ? [a,b] : [b,a]; question = `${x} − ${y}`; answer = x - y; }
  else { question = `${a} × ${b}`; answer = a * b; }

  const options = [answer];
  while (options.length < 4) {
    const w = answer + Math.floor(Math.random()*21) - 10;
    if (w !== answer && w > 0 && !options.includes(w)) options.push(w);
  }
  options.sort(() => Math.random() - 0.5);
  renderMathQuestion(question, options, answer);
}
function renderMathQuestion(text, options, correct) {
  const area = $('#math-area');
  area.innerHTML = `
    <div class="math-question">${text} = ?</div>
    <div class="math-options">
      ${options.map((o) => `<button class="math-opt" data-val="${o}">${o}</button>`).join('')}
    </div>
  `;
  area.querySelectorAll('.math-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!mathActive) return;
      const val = parseInt(btn.dataset.val, 10);
      if (val === correct) {
        mathCorrect++;
        updateMathUI();
        sfxClick();
        nextMathQuestion();
      } else {
        mathTimeLeft = Math.max(0, mathTimeLeft - 2);
        updateMathUI();
        btn.classList.add('wrong');
        beep(220, 0.1, 'sawtooth', 0.04);
        area.querySelectorAll('.math-opt').forEach(b => b.disabled = true);
        if (mathTimeLeft <= 0) { endMath(); return; }
        setTimeout(() => { if (mathActive) nextMathQuestion(); }, 350);
      }
    });
  });
}
function endMath() {
  if (!mathActive) return;
  mathActive = false;
  if (mathTimer) clearInterval(mathTimer);
  const earned = mathCorrect * 20;
  if (earned > 0) { state.money += earned; sfxWin(); floatText('+' + fmt(earned), 'win'); }
  else sfxLose();
  startCooldown('math');
  updateHUD(); updateCooldowns();
  const area = $('#math-area');
  area.innerHTML = `<button class="btn btn-primary btn-big" id="math-retry">${t('tryAgain')}</button>`;
  $('#math-retry').addEventListener('click', startMath);
  const res = $('#math-result');
  res.textContent = t('mathDone', { correct: mathCorrect, earned: fmt(earned) });
  res.className = 'message big ' + (earned > 0 ? 'msg-win' : 'msg-lose');
}

/* ============================================================
   МАГАЗИН
   ============================================================ */
function renderShopButtons() {
  const luckBtn = $('#buy-luck');
  if (luckBtn) {
    if (state.luck >= MAX_LUCK) { luckBtn.disabled = true; luckBtn.textContent = t('maxLuck'); }
    else {
      const cost = luckCost();
      luckBtn.disabled = state.money < cost;
      luckBtn.textContent = `${state.lang === 'ru' ? 'Улучшить за' : 'Upgrade for'} ${fmt(cost)} 💰`;
    }
  }
  const cheatBtn = $('#buy-cheat');
  if (cheatBtn) {
    if (state.cheatUnlocked) { cheatBtn.disabled = true; cheatBtn.textContent = '✅ ' + (state.lang === 'ru' ? 'Разблокировано' : 'Unlocked'); }
    else { cheatBtn.disabled = state.money < CHEAT_UNLOCK_COST; cheatBtn.textContent = t('buyCheatBtn', { cost: fmt(CHEAT_UNLOCK_COST) }); }
  }
  const stealthBtn = $('#buy-stealth');
  if (stealthBtn) {
    if (!state.cheatUnlocked) { stealthBtn.disabled = true; stealthBtn.textContent = state.lang === 'ru' ? 'Требует жульничество' : 'Requires cheating'; }
    else if (state.stealth >= MAX_STEALTH) { stealthBtn.disabled = true; stealthBtn.textContent = t('maxStealth'); }
    else {
      const cost = stealthCost();
      stealthBtn.disabled = state.money < cost;
      stealthBtn.textContent = `${state.lang === 'ru' ? 'Улучшить за' : 'Upgrade for'} ${fmt(cost)} 💰`;
    }
  }
  const ratBtn = $('#buy-rat');
  if (ratBtn) {
    if (state.hasRat) { ratBtn.disabled = true; ratBtn.textContent = t('ratOwned'); }
    else { ratBtn.disabled = false; ratBtn.textContent = t('ratBuyBtn'); }
  }
}
function updateShopUI() {
  $('#luck-level').textContent = state.luck;
  $('#luck-bar-fill').style.width = (state.luck / MAX_LUCK) * 100 + '%';
  $('#luck-bonus').textContent = Math.round(luckFactor() * 100) + '%';
  $('#stealth-level').textContent = state.stealth;
  $('#catch-chance').textContent = Math.round(catchChance() * 100) + '%';
}
function buyLuck() {
  if (state.luck >= MAX_LUCK) return;
  const cost = luckCost();
  if (state.money < cost) { toast(t('notEnough')); return; }
  state.money -= cost; state.luck++;
  sfxWin(); floatText('🍀 +1', 'luck'); updateHUD();
}
function buyCheat() {
  if (state.cheatUnlocked) return;
  if (state.money < CHEAT_UNLOCK_COST) { toast(t('notEnough')); return; }
  state.money -= CHEAT_UNLOCK_COST;
  state.cheatUnlocked = true;
  sfxWin(); toast(t('boughtCheat'));
  updateCheatButtons(); updateHUD();
}
function buyStealth() {
  if (!state.cheatUnlocked || state.stealth >= MAX_STEALTH) return;
  const cost = stealthCost();
  if (state.money < cost) { toast(t('notEnough')); return; }
  state.money -= cost; state.stealth++;
  sfxWin(); floatText('🕵️ +1', 'luck'); updateHUD();
}

/* ============================================================
   СОВЕТЫ / СБРОС
   ============================================================ */
function updateTipsBody() {
  const el = $('#tips-body');
  if (el) el.innerHTML = t('tipsBody');
}
function openTips() { updateTipsBody(); $('#tips-modal').classList.remove('hidden'); }
function closeTips() { $('#tips-modal').classList.add('hidden'); }

function resetProgress() {
  if (!confirm(t('resetConfirm'))) return;
  const lang = state.lang;
  leaveAFK();
  state = { ...defaultState, lang };
  state.mgCooldowns = { ...defaultState.mgCooldowns };
  cheatEffect = null;
  hideAllCheatHints();
  renderRatCompanion();
  renderAfkRatState();
  updateCheatButtons();
  updateHUD();
  closeTips();
  toast(t('resetDone'));
  showScreen('menu');
}

/* ============================================================
   ИНИЦИАЛИЗАЦИЯ
   ============================================================ */
function init() {
  load();
  applyLanguage();
  updateHUD();
  updateCheatButtons();
  renderRatCompanion();
  renderAfkRatState();
  setDie($('#die-1'), 1);
  setDie($('#die-2'), 1);

  setInterval(() => { updateCooldowns(); updateCheatButtons(); }, 500);

  document.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-go]');
    if (nav) { showScreen(nav.dataset.go); return; }
  });

  $$('[data-betop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const op = btn.dataset.betop;
      if (op === '-') state.bet = Math.max(10, state.bet - 50);
      if (op === '+') state.bet = state.bet + 50;
      if (op === 'max') state.bet = Math.max(10, state.money);
      clampBet();
      onBetChanged();
      updateHUD();
      sfxClick();
    });
  });

  $('#btn-lang').addEventListener('click', () => {
    state.lang = state.lang === 'ru' ? 'en' : 'ru';
    applyLanguage();
    toast(t('langChanged', { lang: state.lang.toUpperCase() }));
    sfxClick(); save();
  });

  $('#btn-mute').addEventListener('click', () => {
    state.muted = !state.muted;
    $('#btn-mute').textContent = state.muted ? '🔇' : '🔊';
    if (!state.muted) sfxClick();
    save();
  });

  $('#btn-tips').addEventListener('click', openTips);
  $('#tips-close').addEventListener('click', closeTips);
  $('#tips-modal').addEventListener('click', (e) => { if (e.target.id === 'tips-modal') closeTips(); });
  $('#reset-progress').addEventListener('click', resetProgress);

  $('#rat-companion').addEventListener('click', clickRat);
  $('#afk-rat').addEventListener('click', () => {
    if (!state.hasRat) return;
    sfxRat();
    showAfkRatBubble(randomRatTip());
  });
  $('#buy-rat').addEventListener('click', buyRat);

  $('#afk-back').addEventListener('click', (e) => {
    e.preventDefault();
    showScreen('menu');
  });

  $('#bj-deal').addEventListener('click', bjStart);
  $('#bj-hit').addEventListener('click', bjHit);
  $('#bj-stand').addEventListener('click', bjStand);
  $('#bj-double').addEventListener('click', bjDouble);

  $$('[data-rbet]').forEach((btn) => {
    btn.addEventListener('click', () => roulettePlay(btn.dataset.rbet, null));
  });
  $('#roulette-number-bet').addEventListener('click', () => {
    const num = parseInt($('#roulette-num').value, 10);
    if (isNaN(num) || num < 0 || num > 36) { toast(t('numberError')); return; }
    roulettePlay('number', num);
  });

  $$('[data-dbet]').forEach((btn) => {
    btn.addEventListener('click', () => dicePlay(btn.dataset.dbet));
  });

  $('#slots-spin').addEventListener('click', slotsPlay);

  $$('[data-play]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const game = btn.dataset.play;
      showScreen('mg-' + game);
      if (game === 'clicker') startClicker();
      else if (game === 'reaction') startReaction();
      else if (game === 'math') startMath();
    });
  });
  $('#clicker-start').addEventListener('click', startClicker);
  $('#reaction-start').addEventListener('click', startReaction);
  $('#math-start').addEventListener('click', startMath);

  $('#buy-luck').addEventListener('click', buyLuck);
  $('#buy-cheat').addEventListener('click', buyCheat);
  $('#buy-stealth').addEventListener('click', buyStealth);

  $$('.cheat-toggle').forEach((btn) => {
    btn.addEventListener('click', () => useCheatAbility(btn.dataset.cheatGame));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('#tips-modal').classList.contains('hidden')) closeTips();
      else if (currentScreenId !== 'menu') showScreen('menu');
    }
  });

  window.addEventListener('beforeunload', () => { save(); });
}

/* ============================================================
   ЗАПУСК С УЧЁТОМ МУЛЬТИВКЛАДОК
   ============================================================ */
function onReady() {
  if (window.__casinoTabState === 'active') {
    if (!window.__casinoInitDone) {
      window.__casinoInitDone = true;
      init();
    }
    return;
  }
  document.addEventListener('casino-tab-activated', () => {
    if (!window.__casinoInitDone) {
      window.__casinoInitDone = true;
      init();
    }
  }, { once: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', onReady);
} else {
  onReady();
}
