/* SMART KIDS 3D — lokal, offline ishlaydigan ilova logikasi. */
(() => {
  'use strict';

  const DATA = window.SK_DATA;
  const STORAGE_KEY = 'smart-kids-3d.state.v1';
  const $ = id => document.getElementById(id);
  const allTopics = [
    ...DATA.mathTopics.map(topic => ({ ...topic, subject: 'math' })),
    ...DATA.englishTopics.map(topic => ({ ...topic, subject: 'english' }))
  ];
  const topicById = (id, subject) => allTopics.find(topic => topic.id === id && (!subject || topic.subject === subject));
  const gameById = id => DATA.games.find(game => game.id === id);
  const freshState = () => ({
    version: 1,
    coins: 0,
    stars: 0,
    xp: 0,
    streak: 0,
    lastActive: '',
    progress: { math: {}, english: {} },
    stats: {
      answers: 0, correct: 0, wrong: 0, minutes: 0, lessons: 0, games: 0, perfect: 0,
      subjects: {
        math: { answers: 0, correct: 0, wrong: 0, minutes: 0 },
        english: { answers: 0, correct: 0, wrong: 0, minutes: 0 }
      },
      history: {},
      dailyMinutes: {}
    },
    daily: { date: '', actions: 0, correct: 0, bonusClaimed: false },
    inventory: [],
    badges: [],
    settings: { sound: true, animations: true, speech: true, dailyLimit: 30 },
    parentPin: ''
  });

  let state = loadState();
  let session = null;
  let currentRoute = 'home';
  let currentGameFilter = 'all';
  let parentUnlocked = false;
  let toastTimer = null;
  let audioContext = null;

  function loadState() {
    const base = freshState();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return base;
      return {
        ...base, ...saved,
        progress: { math: { ...base.progress.math, ...(saved.progress?.math || {}) }, english: { ...base.progress.english, ...(saved.progress?.english || {}) } },
        stats: {
          ...base.stats, ...saved.stats,
          subjects: {
            math: { ...base.stats.subjects.math, ...(saved.stats?.subjects?.math || {}) },
            english: { ...base.stats.subjects.english, ...(saved.stats?.subjects?.english || {}) }
          },
          history: { ...base.stats.history, ...(saved.stats?.history || {}) },
          dailyMinutes: { ...base.stats.dailyMinutes, ...(saved.stats?.dailyMinutes || {}) }
        },
        daily: { ...base.daily, ...(saved.daily || {}) },
        settings: { ...base.settings, ...(saved.settings || {}) },
        inventory: Array.isArray(saved.inventory) ? saved.inventory : [],
        badges: Array.isArray(saved.badges) ? saved.badges : []
      };
    } catch (error) {
      return base;
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* Private mode: ilova sessiya ichida ishlaydi. */ }
  }

  function dateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function dateOffset(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return dateKey(date);
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
  }

  function icon(name, className = '') {
    return `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  }

  function shuffle(list) {
    const result = [...list];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const target = Math.floor(Math.random() * (index + 1));
      [result[index], result[target]] = [result[target], result[index]];
    }
    return result;
  }

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function getLevel() { return Math.floor(state.xp / 100) + 1; }

  function getDaily() {
    const today = dateKey();
    if (state.daily.date !== today) state.daily = { date: today, actions: 0, correct: 0, bonusClaimed: false };
    return state.daily;
  }

  function getTopicProgress(subject, topicId) {
    if (!state.progress[subject][topicId]) {
      state.progress[subject][topicId] = { level: 1, correctStreak: 0, wrongStreak: 0, attempts: 0, correct: 0, completed: false };
    }
    return state.progress[subject][topicId];
  }

  function subjectPercent(subject) {
    const topics = subject === 'math' ? DATA.mathTopics : DATA.englishTopics;
    const completed = topics.filter(topic => getTopicProgress(subject, topic.id).completed).length;
    return Math.round(completed / topics.length * 100);
  }

  function touchStreak() {
    const today = dateKey();
    if (state.lastActive === today) return;
    state.streak = state.lastActive === dateOffset(-1) ? state.streak + 1 : 1;
    state.lastActive = today;
  }

  function updateHeader() {
    $('coin-count').textContent = state.coins;
    $('star-count').textContent = state.stars;
    const soundButton = $('sound-button');
    soundButton.innerHTML = icon(state.settings.sound ? 'volume' : 'muted');
    soundButton.setAttribute('aria-label', state.settings.sound ? 'Ovozni o‘chirish' : 'Ovozni yoqish');
    document.body.classList.toggle('reduce-motion', !state.settings.animations);
  }

  function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function tone(frequency = 660, duration = 0.12, type = 'sine') {
    if (!state.settings.sound) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audioContext = audioContext || new AudioContext();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.12, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch (error) { /* Audio talab qilinmasa, vizual aloqa davom etadi. */ }
  }

  function successSound() { tone(660); setTimeout(() => tone(880), 100); }
  function errorSound() { tone(180, 0.22, 'square'); }

  function speak(text, language = 'en-US') {
    if (!state.settings.sound || !state.settings.speech || !text) return;
    if (!('speechSynthesis' in window)) { showToast('Brauzer audio sinovini qo‘llab-quvvatlamaydi. Tinglash tugmasini yana bos.'); return; }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = 0.82;
      window.speechSynthesis.speak(utterance);
    } catch (error) { showToast('Audio ijro etilmadi. Qayta urinib ko‘ring.'); }
  }

  function playWordSound(word) {
    if (!state.settings.sound) return;
    const sounds = { cat: [500, 650], dog: [220, 180], bird: [900, 1200], fish: [350, 350], elephant: [120, 100], monkey: [700, 500] };
    const pattern = sounds[String(word).toLowerCase()];
    if (pattern) pattern.forEach((frequency, index) => setTimeout(() => tone(frequency, 0.16, 'triangle'), index * 180));
    speak(word);
  }

  function celebrate() {
    if (!state.settings.animations) return;
    const root = $('confetti');
    const colors = ['#6c5ce7', '#fdcb6e', '#00b894', '#fd79a8', '#74b9ff'];
    for (let index = 0; index < 34; index += 1) {
      const piece = document.createElement('i');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[index % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.5}s`;
      piece.style.transform = `rotate(${Math.random() * 180}deg)`;
      root.appendChild(piece);
      setTimeout(() => piece.remove(), 3100);
    }
  }

  function touchDailyAction() {
    const daily = getDaily();
    daily.actions += 1;
    return daily;
  }

  function checkBadges() {
    const math = state.stats.subjects.math;
    const english = state.stats.subjects.english;
    const conditions = {
      'first-lesson': state.stats.lessons >= 1,
      'math-explorer': math.correct >= 20,
      'english-explorer': english.correct >= 20,
      'streak-3': state.streak >= 3,
      'star-collector': state.stars >= 10,
      'perfect-score': state.stats.perfect >= 1,
      'game-master': state.stats.games >= 5,
      'coin-saver': state.coins >= 100 || state.badges.includes('coin-saver')
    };
    DATA.badges.forEach(badge => {
      if (conditions[badge.id] && !state.badges.includes(badge.id)) {
        state.badges.push(badge.id);
        setTimeout(() => showToast(`🎉 Yangi medal: ${badge.name}`), 300);
      }
    });
  }

  function recordAnswer(subject, topicId, isCorrect) {
    touchStreak();
    const daily = getDaily();
    const topicProgress = getTopicProgress(subject, topicId);
    const subjectStats = state.stats.subjects[subject];
    state.stats.answers += 1;
    subjectStats.answers += 1;
    topicProgress.attempts += 1;
    if (isCorrect) {
      state.stats.correct += 1;
      state.stats.subjects[subject].correct += 1;
      daily.correct += 1;
      topicProgress.correct += 1;
      topicProgress.correctStreak += 1;
      topicProgress.wrongStreak = 0;
      if (topicProgress.correctStreak >= 3 && topicProgress.level < 5) {
        topicProgress.level += 1;
        topicProgress.correctStreak = 0;
      }
      const bonus = topicProgress.correctStreak >= 2 ? 2 : 0;
      state.coins += 5 + bonus;
      state.xp += 10;
      successSound();
    } else {
      state.stats.wrong += 1;
      subjectStats.wrong += 1;
      topicProgress.wrongStreak += 1;
      topicProgress.correctStreak = 0;
      if (topicProgress.wrongStreak >= 2 && topicProgress.level > 1) {
        topicProgress.level -= 1;
        topicProgress.wrongStreak = 0;
      }
      state.xp += 2;
      errorSound();
    }
    const today = dateKey();
    if (!state.stats.history[today]) state.stats.history[today] = { math: 0, english: 0 };
    state.stats.history[today].math = state.stats.history[today].math || 0;
    state.stats.history[today].english = state.stats.history[today].english || 0;
    state.stats.history[today][subject] += isCorrect ? 1 : 0;
    saveState();
    updateHeader();
    checkBadges();
    return isCorrect ? 5 : 0;
  }

  function trackSessionTime() {
    if (!session?.startedAt || session.timeTracked) return;
    const minutes = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000));
    session.timeTracked = true;
    state.stats.minutes += minutes;
    state.stats.subjects[session.subject].minutes += minutes;
    const today = dateKey();
    state.stats.dailyMinutes[today] = (state.stats.dailyMinutes[today] || 0) + minutes;
    saveState();
  }

  function completeActivity(kind, perfect = false) {
    touchStreak();
    const daily = touchDailyAction();
    if (kind === 'lesson') state.stats.lessons += 1;
    if (kind === 'game') state.stats.games += 1;
    if (perfect) state.stats.perfect += 1;
    state.coins += kind === 'lesson' ? 10 : 15;
    state.xp += kind === 'lesson' ? 20 : 25;
    if (daily.actions >= 3 && !daily.bonusClaimed) {
      daily.bonusClaimed = true;
      state.coins += 20;
      state.stars += 1;
      setTimeout(() => showToast('Kunlik bonus: +20 tanga va +1 yulduz!'), 350);
    }
    saveState(); updateHeader(); checkBadges();
  }

  function weakTopics() {
    return allTopics.map(topic => {
      const progress = getTopicProgress(topic.subject, topic.id);
      return { topic, progress, rate: progress.attempts ? progress.correct / progress.attempts : 1 };
    }).filter(item => item.progress.attempts >= 2 && item.rate < 0.65).sort((a, b) => a.rate - b.rate);
  }

  function renderHome() {
    $('home-level').textContent = getLevel();
    $('home-streak').textContent = `${state.streak} kun`;
    $('home-xp').textContent = state.xp;
    $('math-progress').style.width = `${subjectPercent('math')}%`;
    $('english-progress').style.width = `${subjectPercent('english')}%`;
    const daily = getDaily();
    const dailyPercent = Math.min(100, daily.actions / 3 * 100);
    $('daily-progress').style.width = `${dailyPercent}%`;
    $('daily-progress-label').textContent = `${Math.min(daily.actions, 3)} / 3`;
    $('daily-title').textContent = daily.actions >= 3 ? 'Ajoyib! Bugungi reja bajarildi!' : daily.actions ? 'Yaxshi davom et!' : 'Birinchi qadamni tashla!';
    $('daily-description').textContent = daily.actions >= 3 ? 'Kunlik bonus olindi. Ertaga yana ko‘rishamiz!' : 'Bir dars yoki o‘yinni tugat — kunlik bonusni ol.';
    $('badge-summary').textContent = `${state.badges.length} ta medal`;
    const weak = weakTopics()[0];
    $('home-tip').textContent = weak ? `Hozir ${weak.topic.title} mavzusi ko‘proq mashqni talab qiladi. Kichik qadamlardan boshlaylik!` : 'Xato qilish ham o‘rganishning muhim qismi! Har bir urinish seni kuchliroq qiladi.';
  }

  function topicCard(topic) {
    const subject = topic.subject || (DATA.mathTopics.includes(topic) ? 'math' : 'english');
    const progress = getTopicProgress(subject, topic.id);
    const percent = progress.completed ? 100 : Math.min(90, Math.round(progress.correct / Math.max(1, progress.attempts) * 100));
    const art = subject === 'math' ? `<span class="topic-art math">${escapeHTML(topic.art)}</span>` : `<span class="topic-art english">${escapeHTML(topic.art)}</span>`;
    return `<article class="topic-card">
      <div class="topic-card-top">${art}<span class="topic-level">${progress.completed ? '✓ Tugatildi' : `Daraja ${progress.level}`}</span></div>
      <h3>${escapeHTML(topic.title)}</h3><p>${escapeHTML(topic.description)}</p>
      <div class="topic-card-bottom"><div class="progress-track"><i style="width:${percent}%"></i></div><span>${percent}%</span></div>
      <button class="icon-button topic-start" data-action="start-lesson" data-subject="${subject}" data-topic="${topic.id}" aria-label="${escapeHTML(topic.title)} darsini boshlash">${icon('play')}</button>
    </article>`;
  }

  function renderTopics() {
    $('math-topics').innerHTML = DATA.mathTopics.map(topicCard).join('');
    $('english-topics').innerHTML = DATA.englishTopics.map(topicCard).join('');
  }

  function renderGames() {
    const games = DATA.games.filter(game => currentGameFilter === 'all' || game.subject === currentGameFilter);
    $('games-list').innerHTML = games.map(game => `<button class="game-card" data-action="start-game" data-game="${game.id}">
      <span class="game-card-art ${game.subject}">${icon(game.icon)}</span><h3>${escapeHTML(game.title)}</h3><p>${escapeHTML(game.description)}</p>
      <span class="game-card-footer"><span>${game.subject === 'math' ? 'Matematika' : 'Ingliz tili'} • ${game.count} savol</span><span>${icon('play')}</span></span>
    </button>`).join('');
  }

  function weekChart() {
    const labels = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];
    const days = Array.from({ length: 7 }, (_, index) => {
      const key = dateOffset(index - 6);
      const date = new Date(); date.setDate(date.getDate() + index - 6);
      return { key, label: labels[date.getDay()], value: state.stats.history[key] ? state.stats.history[key].math + state.stats.history[key].english : 0 };
    });
    const max = Math.max(1, ...days.map(day => day.value));
    return `<div class="week-chart">${days.map(day => `<div class="chart-day"><div class="chart-bar-wrap"><i class="chart-bar" style="height:${Math.max(4, day.value / max * 100)}%"></i></div><b>${day.value}</b><span>${day.label}</span></div>`).join('')}</div>`;
  }

  function renderAchievements() {
    const perfect = state.stats.perfect;
    $('achievements-content').innerHTML = `<div class="achievement-hero"><span class="big-trophy">${icon('trophy')}</span><div><h2>Sen bilan faxrlanamiz!</h2><p>Har bir mashq — yangi bosqichga yo‘l.</p></div></div>
      <div class="achievement-stats"><div class="achievement-stat"><b>${state.stars}</b><small>Yulduz</small></div><div class="achievement-stat"><b>${state.badges.length}/${DATA.badges.length}</b><small>Medallar</small></div><div class="achievement-stat"><b>${state.stats.correct}</b><small>To‘g‘ri javob</small></div></div>
      <div class="section-heading"><div><span class="section-kicker">Kolleksiya</span><h2>Medallarim</h2></div></div>
      <div class="badges-grid">${DATA.badges.map(badge => `<div class="badge-card ${state.badges.includes(badge.id) ? 'earned' : ''}"><span class="badge-icon">${badge.icon}</span><b>${escapeHTML(badge.name)}</b><small>${escapeHTML(badge.description)}</small></div>`).join('')}</div>
      <div class="chart-card"><h3>Haftalik faoliyat</h3>${weekChart()}</div>
      <div class="info-card"><h3>${perfect ? '🏆 Mukammal natija qayd etildi!' : 'Kelajak maqsadi'}</h3><p>${perfect ? 'Bir testni to‘liq to‘g‘ri yechding. Afsanaviy natija!' : 'Bitta testda barcha savollarga to‘g‘ri javob ber va yangi medalni ol.'}</p></div>`;
  }

  function renderStore() {
    $('store-balance').textContent = state.coins;
    $('store-grid').innerHTML = DATA.storeItems.map(item => {
      const owned = state.inventory.includes(item.id);
      return `<article class="store-card"><div class="store-card-art">${item.emoji}</div><span class="section-kicker">${escapeHTML(item.type)}</span><h3>${escapeHTML(item.name)}</h3><p>${escapeHTML(item.description)}</p><div class="store-card-footer"><span class="price">${icon('coin')} ${item.price}</span>${owned ? '<span class="owned-label">✓ Sizniki</span>' : `<button class="button secondary small" data-action="buy-item" data-item="${item.id}">Sotib olish</button>`}</div></article>`;
    }).join('');
  }

  function renderParent() {
    const root = $('parent-content');
    if (!state.parentPin) {
      root.innerHTML = `<div class="pin-box"><span class="lock-art">${icon('lock')}</span><h2>PIN-kod yarating</h2><p>Bu panel faqat ota-ona uchun. To‘rt raqamli maxfiy PIN-kod o‘ylab toping.</p><input class="pin-input" id="pin-input" type="password" inputmode="numeric" maxlength="4" placeholder="••••" aria-label="Yangi PIN-kod"><div class="modal-actions"><button class="button primary" data-action="setup-pin">PIN-kodni saqlash</button></div></div>`;
      return;
    }
    if (!parentUnlocked) {
      root.innerHTML = `<div class="pin-box"><span class="lock-art">${icon('lock')}</span><h2>Xush kelibsiz, ota-ona!</h2><p>Davom etish uchun oldingi to‘rt raqamli PIN-kodingizni kiriting.</p><input class="pin-input" id="pin-input" type="password" inputmode="numeric" maxlength="4" placeholder="••••" aria-label="PIN-kod"><div class="modal-actions"><button class="button primary" data-action="unlock-parent">Panelni ochish</button></div></div>`;
      return;
    }
    const math = state.stats.subjects.math, english = state.stats.subjects.english;
    const weak = weakTopics();
    root.innerHTML = `<div class="parent-grid"><div class="parent-stat"><b>${state.stats.answers}</b><small>Jami javob</small></div><div class="parent-stat"><b>${state.stats.correct}</b><small>To‘g‘ri</small></div><div class="parent-stat"><b>${state.stats.wrong}</b><small>Xato</small></div><div class="parent-stat"><b>${state.stats.dailyMinutes[dateKey()] || 0}/${state.settings.dailyLimit} min</b><small>Bugungi vaqt / limit</small></div></div>
      <div class="parent-card"><h3>Fanlar bo‘yicha natija</h3><div class="weak-list"><div class="weak-item good"><span>Matematika</span><b>${math.answers ? Math.round(math.correct / math.answers * 100) : 0}%</b></div><div class="weak-item good"><span>Ingliz tili</span><b>${english.answers ? Math.round(english.correct / english.answers * 100) : 0}%</b></div></div></div>
      <div class="chart-card"><h3>So‘nggi 7 kunlik faoliyat</h3>${weekChart()}</div>
      <div class="parent-card"><h3>Qiyin bo‘layotgan mavzular</h3>${weak.length ? `<div class="weak-list">${weak.slice(0, 5).map(item => `<div class="weak-item"><span>${item.topic.subject === 'math' ? 'Matematika' : 'Ingliz tili'} · ${escapeHTML(item.topic.title)}</span><b>${Math.round(item.rate * 100)}%</b></div>`).join('')}</div>` : '<p>Hali yetarli mashq bajarilmadi. Birinchi darslardan so‘ng tahlil paydo bo‘ladi.</p>'}</div>
      <div class="parent-card"><h3>Kunlik o‘qish vaqti</h3><div class="setting-row"><div><b>Maksimal mashq vaqti</b><small>Minutlarda belgilang</small></div><input id="daily-limit" type="number" min="5" max="180" step="5" value="${state.settings.dailyLimit}" aria-label="Kunlik limit"><button class="button secondary small" data-action="save-limit">Saqlash</button></div></div>
      <div class="parent-card"><h3>Maxfiylik va jami vaqt</h3><p>Umumiy mashq vaqti: <b>${state.stats.minutes} minut</b>. PIN-kod va natijalar faqat shu qurilmada LocalStorage ichida saqlanadi. Shaxsiy ma’lumot so‘ralmaydi.</p><div class="modal-actions"><button class="button secondary" data-action="change-pin">PIN-kodni o‘zgartirish</button><button class="button secondary" data-action="lock-parent">Panelni yopish</button></div></div>`;
  }

  function showRoute(route) {
    if (!['home', 'math', 'english', 'games', 'achievements', 'store', 'parent', 'lesson', 'game'].includes(route)) route = 'home';
    if (currentRoute === 'game' && route !== 'game' && session?.timer) clearInterval(session.timer);
    currentRoute = route;
    document.querySelectorAll('.screen').forEach(screen => screen.classList.toggle('active', screen.id === `screen-${route}`));
    document.querySelectorAll('.bottom-nav button').forEach(button => button.classList.toggle('active', button.dataset.route === route || (route === 'lesson' && button.dataset.route === session?.subject) || (route === 'game' && button.dataset.route === session?.subject)));
    if (route === 'home') renderHome();
    if (route === 'math' || route === 'english') renderTopics();
    if (route === 'games') renderGames();
    if (route === 'achievements') renderAchievements();
    if (route === 'store') renderStore();
    if (route === 'parent') renderParent();
    window.scrollTo({ top: 0, behavior: state.settings.animations ? 'smooth' : 'auto' });
  }

  function openModal(content) {
    $('modal-root').innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${content}<button class="icon-button" data-action="close-modal" aria-label="Yopish" style="float:right;margin-top:-38px">×</button></div></div>`;
  }

  function closeModal() { $('modal-root').innerHTML = ''; }

  function openSettings() {
    openModal(`<h2>Sozlamalar</h2><p>Ovoz, animatsiya va ta'lim muhitini o‘zgartiring.</p>
      <div class="setting-row"><div><b>Ovoz effektlari</b><small>To‘g‘ri/xato javobi ovozi</small></div><input type="checkbox" data-setting="sound" ${state.settings.sound ? 'checked' : ''}></div>
      <div class="setting-row"><div><b>Animatsiyalar</b><small>Yengil va silliq animatsiyalar</small></div><input type="checkbox" data-setting="animations" ${state.settings.animations ? 'checked' : ''}></div>
      <div class="setting-row"><div><b>Inglizcha talaffuz</b><small>Brauzer audio sintezi</small></div><input type="checkbox" data-setting="speech" ${state.settings.speech ? 'checked' : ''}></div>
      <div class="modal-actions"><button class="button primary" data-action="close-modal">Tayyor</button></div>`);
  }

  function visualHTML(visual, speakText) {
    if (!visual) return '';
    if (visual.type === 'objects') {
      return `<div class="visual-stage"><div><div class="object-row">${Array.from({ length: visual.count }, () => `<span class="object-emoji">${visual.emoji}</span>`).join('')}</div>${visual.label ? `<p style="text-align:center;margin:10px 0 0">${escapeHTML(visual.label)}</p>` : ''}</div></div>`;
    }
    if (visual.type === 'groups') {
      return `<div class="visual-stage"><div class="object-row">${Array.from({ length: visual.groups }, (_, group) => `<div style="padding:8px;border-radius:12px;background:#fff;text-align:center"><small>${group + 1}-guruh</small><div class="object-row">${Array.from({ length: visual.each }, () => `<span class="object-emoji" style="font-size:1.35rem">${visual.emoji}</span>`).join('')}</div></div>`).join('')}</div></div>`;
    }
    if (visual.type === 'expression') return `<div class="visual-stage"><div class="question-text" style="margin:0;font-size:clamp(1.4rem,5vw,2.4rem)">${escapeHTML(visual.text)}</div></div>`;
    if (visual.type === 'english') return `<div class="visual-stage"><div style="text-align:center"><div style="font-size:3.5rem">${visual.emoji || '🔤'}</div><b style="font-size:1.5rem;color:var(--primary)">${escapeHTML(visual.word)}</b><p style="margin:4px 0 0">${escapeHTML(visual.uz)}</p></div></div>`;
    if (visual.type === 'audio') return `<div class="visual-stage"><button class="audio-button" data-action="speak" data-text="${escapeHTML(speakText || visual.label || 'Listen')}" data-lang="en-US">${icon('volume')} Audio tinglash</button></div>`;
    if (visual.type === 'phrase') return `<div class="visual-stage"><div class="question-text" style="margin:0">${escapeHTML(visual.text)}</div></div>`;
    if (visual.type === 'clock') {
      const minuteAngle = visual.minute * 6, hourAngle = (visual.hour % 12) * 30 + visual.minute * 0.5;
      return `<div class="visual-stage"><svg viewBox="0 0 160 160" style="max-width:150px;stroke:#292745"><circle cx="80" cy="80" r="65" fill="#fff" stroke-width="5"/><circle cx="80" cy="80" r="5" fill="#6c5ce7"/><path d="M80 80V35" stroke-width="6" transform="rotate(${hourAngle} 80 80)"/><path d="M80 80V22" stroke-width="4" transform="rotate(${minuteAngle} 80 80)"/><path d="M80 15v10M80 135v10M15 80h10M135 80h10" stroke-width="4"/></svg></div>`;
    }
    if (visual.type === 'shape') {
      const shape = visual.shape === 'Doira' ? '<circle cx="80" cy="80" r="48" fill="#a29bfe" stroke="#6c5ce7" stroke-width="5"/>' : visual.shape === 'Uchburchak' ? '<path d="M80 25 140 135H20Z" fill="#fdcb6e" stroke="#d99e00" stroke-width="5"/>' : visual.shape === 'Kvadrat' ? '<rect x="35" y="35" width="90" height="90" rx="8" fill="#55efc4" stroke="#00b894" stroke-width="5"/>' : '<rect x="25" y="45" width="110" height="75" rx="8" fill="#74b9ff" stroke="#2274c9" stroke-width="5"/>';
      return `<div class="visual-stage"><svg viewBox="0 0 160 160" style="max-width:150px">${shape}</svg></div>`;
    }
    return '';
  }

  function prepareQuestion(question) {
    return { ...question, options: shuffle(question.options) };
  }

  function playerHeader(title, subtitle, step, total) {
    return `<div class="player-top"><button class="icon-button" data-action="exit-player" aria-label="Orqaga">${icon('back')}</button><div class="player-title"><span class="section-kicker">SMART KIDS 3D</span><h1>${escapeHTML(title)}</h1><p>${escapeHTML(subtitle)}</p></div></div><div class="player-progress"><div class="progress-track"><i style="width:${total ? step / total * 100 : 0}%"></i></div><span>${step} / ${total}</span></div>`;
  }

  function dailyLimitReached() {
    return (state.stats.dailyMinutes[dateKey()] || 0) >= state.settings.dailyLimit;
  }

  function canStartActivity() {
    if (!dailyLimitReached()) return true;
    showToast(`Bugungi mashq limiti (${state.settings.dailyLimit} minut) tugadi. Tanaffus qiling!`);
    return false;
  }

  function startLesson(subject, topicId) {
    if (!canStartActivity()) return;
    const topic = topicById(topicId, subject);
    if (!topic || topic.subject !== subject) return;
    session = { type: 'lesson', subject, topic, step: 0, startedAt: Date.now() };
    showRoute('lesson'); renderLesson();
  }

  function renderLesson() {
    if (!session || session.type !== 'lesson') return;
    const { topic, subject } = session;
    const words = topic.words || [];
    $('lesson-content').innerHTML = `<div class="player-shell">${playerHeader(topic.title, subject === 'math' ? 'Matematika · nazariya va misol' : 'English · so‘z va talaffuz', 1, 3)}<div class="lesson-card"><div class="lesson-hero"><div><span class="section-kicker">Birinchi qadam</span><h2>${escapeHTML(topic.short || topic.title)}</h2><p>${escapeHTML(topic.description)}</p></div><span class="lesson-hero-art">${escapeHTML(topic.art)}</span></div><div class="theory-box"><p>${escapeHTML(topic.theory)}</p></div>${words.length ? `<div style="margin-top:15px">${words.map(item => `<span class="word-chip">${item.emoji || '🔤'} <b>${escapeHTML(item.en)}</b> <small>${escapeHTML(item.uz)}</small><button class="audio-button" data-action="speak" data-text="${escapeHTML(item.en)}" data-lang="en-US" aria-label="${escapeHTML(item.en)} talaffuzini tinglash">${icon('volume')}</button></span>`).join('')}</div>` : ''}<div class="example-grid">${topic.examples.map(example => `<div class="example-box"><small>Namuna</small><b>${escapeHTML(example[0])}</b><span> — ${escapeHTML(example[1])}</span></div>`).join('')}</div>${subject === 'english' ? `<button class="audio-button" data-action="lesson-audio">${icon('volume')} Namuna audio tinglash</button>` : ''}<div class="lesson-actions"><button class="button secondary" data-route="${subject}">${icon('back')} Mavzularga qaytish</button><button class="button primary" data-action="start-lesson-quiz">${icon('play')} Mashqni boshlash</button></div></div></div>`;
  }

  function startLessonQuiz() {
    if (!session || session.type !== 'lesson') return;
    session = { type: 'lessonQuiz', subject: session.subject, topic: session.topic, index: 0, correct: 0, total: 5, current: null, locked: false, startedAt: session.startedAt };
    nextLessonQuestion();
  }

  function nextLessonQuestion() {
    if (!session || session.type !== 'lessonQuiz') return;
    if (session.index >= session.total) { finishLesson(); return; }
    const progress = getTopicProgress(session.subject, session.topic.id);
    session.current = prepareQuestion(session.topic.make(progress.level));
    session.locked = false;
    showRoute('game');
    renderQuestion();
  }

  function startGame(gameId) {
    if (!canStartActivity()) return;
    const game = gameById(gameId);
    if (!game) return;
    const topic = topicById(game.topic, game.subject);
    if (!topic) return;
    if (['match', 'memory', 'build'].includes(game.type)) {
      startSpecialGame(game, topic);
      return;
    }
    session = { type: 'game', game, subject: game.subject, topic, index: 0, correct: 0, total: game.count, time: game.time || 0, left: game.time || 0, timer: null, current: null, locked: false, startedAt: Date.now() };
    showRoute('game');
    if (session.time) startGameTimer();
    nextGameQuestion();
  }

  function startGameTimer() {
    if (!session?.time) return;
    session.timer = setInterval(() => {
      if (!session || session.type !== 'game') return;
      session.left -= 1;
      const timer = $('game-timer');
      if (timer) timer.textContent = `${Math.floor(session.left / 60)}:${String(session.left % 60).padStart(2, '0')}`;
      if (session.left <= 0) finishGame(true);
    }, 1000);
  }

  function nextGameQuestion() {
    if (!session || session.type !== 'game') return;
    if (session.index >= session.total || (session.time && session.left <= 0)) { finishGame(); return; }
    const progress = getTopicProgress(session.subject, session.topic.id);
    let question = session.topic.make(progress.level);
    if (['listen', 'shop', 'chat'].includes(session.game.type) && session.topic.words) {
      const item = pick(session.topic.words);
      question = {
        prompt: session.game.type === 'listen' ? 'Audio tingla va to‘g‘ri so‘zni tanla.' : session.game.type === 'shop' ? `Supermarket: “${item.uz}” inglizcha qanday ataladi?` : `“${item.uz}” uchun to‘g‘ri gapni tanla.`,
        options: shuffle([item.en, ...shuffle(session.topic.words.filter(other => other.en !== item.en).map(other => other.en)).slice(0, 3)]),
        answer: item.en,
        explanation: `${item.en} — ${item.uz}.`,
        visual: { type: 'audio', label: item.en }, speak: item.en
      };
    }
    session.current = prepareQuestion(question);
    session.locked = false;
    renderQuestion();
    const speech = session.current.speak;
    if (['listen', 'shop', 'chat'].includes(session.game.type) && speech) setTimeout(() => {
      if (session?.current?.speak === speech) playWordSound(speech);
    }, 350);
  }

  function renderQuestion() {
    if (!session?.current) return;
    const isLesson = session.type === 'lessonQuiz';
    const game = session.game;
    const title = isLesson ? session.topic.title : game.title;
    const subtitle = isLesson ? 'Mustaqil mashq' : `${game.subject === 'math' ? 'Matematika' : 'Ingliz tili'} · interaktiv o‘yin`;
    const step = isLesson ? session.index + 1 : session.index + 1;
    const total = isLesson ? session.total : session.total;
    const timer = !isLesson && session.time ? `<span class="game-timer" id="game-timer">${icon('clock')} ${Math.floor(session.left / 60)}:${String(session.left % 60).padStart(2, '0')}</span>` : '';
    const score = !isLesson ? `<span class="game-score">${icon('coin')} ${session.correct} to‘g‘ri</span>` : '';
    $('game-content').innerHTML = `<div class="player-shell">${playerHeader(title, subtitle, step, total)}<div class="game-card-player"><div class="row" style="display:flex;justify-content:space-between;gap:8px;margin-bottom:12px"><span class="question-label">${isLesson ? 'MASHQ' : 'SAVOL'}</span><div style="display:flex;gap:10px;align-items:center">${timer}${score}</div></div><div class="question-text">${escapeHTML(session.current.prompt)}</div>${visualHTML(session.current.visual, session.current.speak)}<div class="answer-grid">${session.current.options.map((option, index) => `<button class="answer-button" data-action="answer" data-index="${index}"><span class="answer-letter">${'ABCD'[index]}</span><span>${escapeHTML(option)}</span></button>`).join('')}</div><div id="answer-feedback"></div></div></div>`;
  }

  function answerQuestion(index) {
    if (!session?.current || session.locked || !['lessonQuiz', 'game'].includes(session.type)) return;
    session.locked = true;
    const question = session.current;
    const selected = question.options[index];
    const isCorrect = selected === question.answer;
    if (isCorrect) session.correct += 1;
    recordAnswer(session.subject, session.topic.id, isCorrect);
    document.querySelectorAll('.answer-button').forEach((button, buttonIndex) => {
      button.disabled = true;
      if (question.options[buttonIndex] === question.answer) button.classList.add('correct');
      if (buttonIndex === index && !isCorrect) button.classList.add('wrong');
    });
    const feedback = $('answer-feedback');
    if (feedback) feedback.innerHTML = `<div class="feedback ${isCorrect ? 'good' : 'bad'}"><b>${isCorrect ? '🎉 To‘g‘ri! Juda yaxshi!' : '💡 Yaqin! Yana urinib ko‘ring.'}</b>${escapeHTML(question.explanation)}</div><div class="game-actions"><button class="button primary" data-action="next-question">${session.index + 1 >= session.total ? 'Natijani ko‘rish' : 'Keyingi savol'} ${icon('arrow')}</button></div>`;
  }

  function nextQuestion() {
    if (!session) return;
    if (session.type === 'lessonQuiz') { session.index += 1; nextLessonQuestion(); }
    else if (session.type === 'game') { session.index += 1; nextGameQuestion(); }
  }

  function finishLesson() {
    if (!session || session.type !== 'lessonQuiz') return;
    const result = { subject: session.subject, topic: session.topic, correct: session.correct, total: session.total, kind: 'lesson' };
    const progress = getTopicProgress(session.subject, session.topic.id);
    if (result.correct >= 4) progress.completed = true;
    trackSessionTime();
    completeActivity('lesson', result.correct === result.total);
    state.stars += result.correct >= 4 ? 3 : 1;
    saveState(); updateHeader(); checkBadges();
    session = { type: 'result', result };
    renderResult();
  }

  function finishGame(reason = false) {
    if (!session || !['game', 'match', 'memory', 'build'].includes(session.type)) return;
    if (session.timer) clearInterval(session.timer);
    const result = { subject: session.subject, topic: session.topic, game: session.game, correct: session.correct, total: session.total, kind: 'game', reason };
    trackSessionTime();
    completeActivity('game', result.total > 0 && result.correct === result.total);
    const percent = result.total ? result.correct / result.total : 0;
    state.stars += percent >= 0.8 ? 3 : percent >= 0.5 ? 2 : 1;
    saveState(); updateHeader(); checkBadges();
    session = { type: 'result', result };
    renderResult();
  }

  function renderResult() {
    if (!session || session.type !== 'result') return;
    const { result } = session;
    const percent = result.total ? Math.round(result.correct / result.total * 100) : 0;
    const stars = percent >= 80 ? 3 : percent >= 50 ? 2 : 1;
    const title = percent === 100 ? 'Mukammal natija!' : percent >= 70 ? 'Juda yaxshi!' : percent >= 40 ? 'Yaxshi urinish!' : 'Davom et, sen uddalaysan!';
    showRoute('game');
    $('game-content').innerHTML = `<div class="result-card"><div class="result-emoji">${percent >= 70 ? '🏆' : '🌱'}</div><span class="section-kicker">${result.kind === 'lesson' ? 'Dars yakuni' : 'O‘yin yakuni'}</span><h1>${title}</h1><p>${escapeHTML(result.topic.title)} bo‘yicha ${result.correct} / ${result.total} to‘g‘ri javob (${percent}%).</p><div class="result-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><div class="result-rewards"><span class="reward-chip">${icon('coin')} +${result.kind === 'lesson' ? 10 : 15} bonus</span><span class="reward-chip">${icon('star')} +${stars} yulduz</span></div><div class="result-actions"><button class="button primary" data-action="${result.kind === 'lesson' ? 'retry-lesson' : 'retry-game'}" data-subject="${result.subject}" data-topic="${result.topic.id}" data-game="${result.game?.id || ''}">${icon('play')} Yana urinish</button><button class="button secondary" data-route="${result.subject}">${icon('book')} Mavzularga qaytish</button><button class="button secondary" data-route="home">${icon('home')} Bosh sahifa</button></div></div>`;
    if (percent >= 70) celebrate();
  }

  function startSpecialGame(game, topic) {
    const words = shuffle(topic.words || []).slice(0, game.type === 'memory' ? 4 : 6);
    if (words.length < 2) { showToast('Bu o‘yin uchun yetarli so‘z topilmadi.'); return; }
    if (game.type === 'match') {
      session = { type: 'match', game, subject: game.subject, topic, words, rightWords: shuffle(words), total: words.length, correct: 0, matched: [], selectedLeft: null, selectedRight: null, locked: false, startedAt: Date.now() };
      showRoute('game'); renderMatch();
    } else if (game.type === 'memory') {
      session = { type: 'memory', game, subject: game.subject, topic, words, cards: shuffle(words.flatMap((word, pair) => [{ pair, word }, { pair, word }])), total: words.length, correct: 0, matched: [], flipped: [], locked: false, startedAt: Date.now() };
      showRoute('game'); renderMemory();
    } else {
      session = { type: 'build', game, subject: game.subject, topic, words, total: words.length, correct: 0, index: 0, placed: [], bank: [], currentWord: null, locked: false, feedback: null, startedAt: Date.now() };
      showRoute('game'); setupBuildWord();
    }
  }

  function specialPlayerHeader(step) {
    return playerHeader(session.game.title, `${session.game.subject === 'math' ? 'Matematika' : 'Ingliz tili'} · interaktiv o‘yin`, step, session.total);
  }

  function renderMatch() {
    if (!session || session.type !== 'match') return;
    const left = session.words.map((word, index) => {
      const matched = session.matched.includes(word.en);
      const selected = session.selectedLeft === index;
      return `<button class="match-button ${matched ? 'matched' : selected ? 'selected' : ''}" data-action="match-item" data-side="left" data-index="${index}" ${matched ? 'disabled' : ''}>${word.emoji || '🔤'} ${escapeHTML(word.en)}</button>`;
    }).join('');
    const right = session.rightWords.map((word, index) => {
      const matched = session.matched.includes(word.en);
      const selected = session.selectedRight === index;
      return `<button class="match-button ${matched ? 'matched' : selected ? 'selected' : ''}" data-action="match-item" data-side="right" data-index="${index}" ${matched ? 'disabled' : ''}>${escapeHTML(word.uz)}</button>`;
    }).join('');
    $('game-content').innerHTML = `<div class="player-shell">${specialPlayerHeader(session.matched.length + 1)}<div class="game-card-player"><span class="question-label">JUFTLIK TOPISH</span><div class="question-text">Inglizcha so‘zni o‘zbekcha ma’nosi bilan juftlang.</div><div class="match-grid"><div>${left}</div><div>${right}</div></div><p style="margin:15px 0 0;text-align:center">Topilgan juftlik: <b>${session.matched.length} / ${session.total}</b></p></div></div>`;
  }

  function matchItem(side, index) {
    if (!session || session.type !== 'match' || session.locked) return;
    if (side === 'left') session.selectedLeft = index; else session.selectedRight = index;
    if (session.selectedLeft === null || session.selectedRight === null) { renderMatch(); return; }
    const leftWord = session.words[session.selectedLeft];
    const rightWord = session.rightWords[session.selectedRight];
    if (leftWord.en === rightWord.en) {
      session.matched.push(leftWord.en);
      session.correct += 1;
      session.selectedLeft = null; session.selectedRight = null;
      recordAnswer('english', session.topic.id, true);
      if (session.matched.length === session.total) { renderMatch(); setTimeout(() => finishGame(), 450); }
      else renderMatch();
    } else {
      session.locked = true;
      recordAnswer('english', session.topic.id, false);
      showToast('Bu juftlik emas. Yana urinib ko‘ring!');
      renderMatch();
      setTimeout(() => { if (session?.type === 'match') { session.selectedLeft = null; session.selectedRight = null; session.locked = false; renderMatch(); } }, 650);
    }
  }

  function renderMemory() {
    if (!session || session.type !== 'memory') return;
    const cards = session.cards.map((card, index) => {
      const open = session.flipped.includes(index) || session.matched.includes(card.pair);
      return `<button class="memory-card ${open ? session.matched.includes(card.pair) ? 'matched' : 'flipped' : ''}" data-action="memory-card" data-index="${index}" aria-label="${open ? escapeHTML(card.word.en) : 'Yopiq karta'}">${open ? `${card.word.emoji || '🔤'}<br><small>${escapeHTML(card.word.en)}</small>` : '?'}</button>`;
    }).join('');
    $('game-content').innerHTML = `<div class="player-shell">${specialPlayerHeader(session.matched.length + 1)}<div class="game-card-player"><span class="question-label">XHOTIRA O‘YINI</span><div class="question-text">Bir xil so‘zli kartalarni toping.</div><div class="memory-grid">${cards}</div><p style="text-align:center;margin:15px 0 0">Juftlik: <b>${session.matched.length} / ${session.total}</b></p></div></div>`;
  }

  function memoryCard(index) {
    if (!session || session.type !== 'memory' || session.locked || session.flipped.includes(index) || session.matched.includes(session.cards[index].pair)) return;
    session.flipped.push(index);
    if (session.flipped.length < 2) { renderMemory(); return; }
    session.locked = true;
    const [first, second] = session.flipped;
    const firstCard = session.cards[first], secondCard = session.cards[second];
    const isMatch = firstCard.pair === secondCard.pair;
    if (isMatch) {
      session.matched.push(firstCard.pair); session.correct += 1;
      recordAnswer('english', session.topic.id, true);
    } else recordAnswer('english', session.topic.id, false);
    renderMemory();
    setTimeout(() => {
      if (!session || session.type !== 'memory') return;
      session.flipped = []; session.locked = false;
      if (session.matched.length === session.total) finishGame(); else renderMemory();
    }, isMatch ? 450 : 800);
  }

  function setupBuildWord() {
    if (!session || session.type !== 'build') return;
    if (session.index >= session.total) { finishGame(); return; }
    session.currentWord = session.words[session.index];
    const letters = session.currentWord.en.replace(/\s/g, '').split('');
    session.bank = shuffle(letters.map((letter, id) => ({ letter, id })));
    session.placed = []; session.locked = false; session.feedback = null;
    renderBuild();
  }

  function renderBuild() {
    if (!session || session.type !== 'build' || !session.currentWord) return;
    const target = session.currentWord.en.replace(/\s/g, '');
    const placedLetters = session.placed.map(id => session.bank.find(letter => letter.id === id)?.letter || '');
    const feedback = session.feedback ? `<div class="feedback ${session.feedback.correct ? 'good' : 'bad'}"><b>${session.feedback.correct ? '🎉 To‘g‘ri! Juda yaxshi!' : '💡 To‘g‘ri so‘z:'}</b>${escapeHTML(session.feedback.correct ? session.currentWord.en + ' — ' + session.currentWord.uz : target)}</div><div class="game-actions"><button class="button primary" data-action="next-special">${session.index + 1 >= session.total ? 'Natijani ko‘rish' : 'Keyingi so‘z'} ${icon('arrow')}</button></div>` : '';
    const promptArt = `<div class="visual-stage"><div style="text-align:center"><div style="font-size:3.5rem">${session.currentWord.emoji || '🔤'}</div><p style="margin:4px 0 0">${escapeHTML(session.currentWord.uz)}</p></div></div>`;
    $('game-content').innerHTML = `<div class="player-shell">${specialPlayerHeader(session.index + 1)}<div class="game-card-player"><span class="question-label">SO‘Z YASASH</span><div class="question-text">“${escapeHTML(session.currentWord.uz)}” so‘zni harflar orqali yasha.</div>${promptArt}<div class="answer-line">${placedLetters.length ? placedLetters.join(' ') : 'Harflarni shu yerga joylashtiring'}</div><div class="letter-bank">${session.bank.map(letter => `<button class="letter-button ${session.placed.includes(letter.id) ? 'used' : ''}" data-action="build-letter" data-index="${letter.id}" ${session.locked ? 'disabled' : ''}>${escapeHTML(letter.letter)}</button>`).join('')}</div><div class="game-actions"><button class="button secondary" data-action="build-reset">Tozalash</button><button class="button primary" data-action="build-check" ${session.locked ? 'disabled' : ''}>${icon('check')} Tekshirish</button></div>${feedback}</div></div>`;
  }

  function buildLetter(id) {
    if (!session || session.type !== 'build' || session.locked || session.placed.includes(id)) return;
    session.placed.push(id); renderBuild();
  }

  function buildCheck() {
    if (!session || session.type !== 'build' || session.locked) return;
    const target = session.currentWord.en.replace(/\s/g, '');
    const answer = session.placed.map(id => session.bank.find(letter => letter.id === id)?.letter || '').join('');
    if (answer.length !== target.length) { showToast('Barcha harflarni joylang!'); return; }
    const isCorrect = answer.toLowerCase() === target.toLowerCase();
    session.locked = true;
    if (isCorrect) session.correct += 1;
    recordAnswer('english', session.topic.id, isCorrect);
    session.feedback = { correct: isCorrect };
    renderBuild();
  }

  function nextSpecial() {
    if (!session || session.type !== 'build') return;
    session.index += 1; setupBuildWord();
  }

  async function hashPin(pin) {
    const value = `smart-kids-3d:${pin}`;
    if (window.crypto?.subtle) {
      const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
      return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
    }
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0;
    return `local-${Math.abs(hash)}`;
  }

  function resetProgress() {
    state = freshState();
    parentUnlocked = false;
    session = null;
    saveState(); updateHeader(); closeModal(); showRoute('home');
    showToast('Barcha natijalar qayta tiklandi.');
  }

  async function handleAction(action, element) {
    const data = element.dataset;
    if (action === 'toggle-sound') {
      state.settings.sound = !state.settings.sound;
      if (!state.settings.sound && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      saveState(); updateHeader(); showToast(state.settings.sound ? 'Ovoz yoqildi.' : 'Ovoz o‘chirildi.');
    } else if (action === 'open-settings') openSettings();
    else if (action === 'close-modal') closeModal();
    else if (action === 'start-daily') {
      const weak = weakTopics()[0];
      const topic = weak?.topic || { ...DATA.mathTopics.find(item => item.id === 'addition'), subject: 'math' };
      startLesson(topic.subject, topic.id);
    } else if (action === 'start-lesson') startLesson(data.subject, data.topic);
    else if (action === 'start-lesson-quiz') startLessonQuiz();
    else if (action === 'answer') answerQuestion(Number(data.index));
    else if (action === 'next-question') nextQuestion();
    else if (action === 'start-game') startGame(data.game);
    else if (action === 'retry-game') startGame(data.game);
    else if (action === 'retry-lesson') { startLesson(data.subject, data.topic); startLessonQuiz(); }
    else if (action === 'exit-player') {
      const subject = session?.subject || 'home';
      if (session?.timer) clearInterval(session.timer);
      trackSessionTime();
      session = null; showRoute(subject);
    } else if (action === 'speak') speak(data.text, data.lang || 'en-US');
    else if (action === 'lesson-audio') {
      const word = session?.topic?.words?.[0];
      if (word) speak(word.en); else showToast('Bu mavzuda audio namuna yo‘q.');
    } else if (action === 'buy-item') {
      const item = DATA.storeItems.find(entry => entry.id === data.item);
      if (!item) return;
      if (state.inventory.includes(item.id)) { showToast('Bu mukofot sizda mavjud.'); return; }
      if (state.coins < item.price) { showToast(`Yetarli tanga yo‘q. Yana ${item.price - state.coins} ta tanga kerak.`); return; }
      state.coins -= item.price; state.inventory.push(item.id); saveState(); updateHeader(); renderStore(); successSound(); showToast(`${item.name} sotib olindi!`);
    } else if (action === 'setup-pin') {
      const pin = $('pin-input')?.value || '';
      if (!/^\d{4}$/.test(pin)) { showToast('PIN-kod aynan 4 ta raqamdan iborat bo‘lsin.'); return; }
      state.parentPin = await hashPin(pin); parentUnlocked = true; saveState(); renderParent(); showToast('PIN-kod saqlandi.');
    } else if (action === 'unlock-parent') {
      const pin = $('pin-input')?.value || '';
      const hash = await hashPin(pin);
      if (hash === state.parentPin) { parentUnlocked = true; renderParent(); }
      else { errorSound(); showToast('PIN-kod noto‘g‘ri. Yana urinib ko‘ring.'); }
    } else if (action === 'change-pin') {
      state.parentPin = ''; parentUnlocked = false; saveState(); renderParent(); showToast('Yangi PIN-kod yarating.');
    } else if (action === 'lock-parent') { parentUnlocked = false; renderParent(); }
    else if (action === 'save-limit') {
      const value = Math.max(5, Math.min(180, Number($('daily-limit')?.value) || 30));
      state.settings.dailyLimit = value; saveState(); renderParent(); showToast('Kunlik limit saqlandi.');
    } else if (action === 'reset-progress') {
      openModal(`<h2>Natijalarni o‘chirishmi?</h2><p>Bu amal tangalar, medallar va barcha o‘zlashtirish natijalarini o‘chiradi. Buni qaytib bo‘lmaydi.</p><div class="modal-actions"><button class="button secondary" data-action="close-modal">Bekor qilish</button><button class="button danger" data-action="confirm-reset">Ha, o‘chir</button></div>`);
    } else if (action === 'confirm-reset') resetProgress();
    else if (action === 'match-item') matchItem(data.side, Number(data.index));
    else if (action === 'memory-card') memoryCard(Number(data.index));
    else if (action === 'build-letter') buildLetter(Number(data.index));
    else if (action === 'build-check') buildCheck();
    else if (action === 'build-reset') { if (session?.type === 'build' && !session.locked) { session.placed = []; renderBuild(); } }
    else if (action === 'next-special') nextSpecial();
  }

  document.addEventListener('click', event => {
    if (event.target.classList.contains('modal-backdrop')) { closeModal(); return; }
    const routeButton = event.target.closest('[data-route]');
    if (routeButton) { event.preventDefault(); closeModal(); showRoute(routeButton.dataset.route); return; }
    const filterButton = event.target.closest('[data-game-filter]');
    if (filterButton) {
      currentGameFilter = filterButton.dataset.gameFilter;
      document.querySelectorAll('[data-game-filter]').forEach(button => button.classList.toggle('active', button === filterButton));
      renderGames(); return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (actionButton) { event.preventDefault(); handleAction(actionButton.dataset.action, actionButton); }
  });

  document.addEventListener('change', event => {
    const setting = event.target.closest('[data-setting]');
    if (!setting) return;
    state.settings[setting.dataset.setting] = setting.checked;
    if (!setting.checked && setting.dataset.setting === 'sound' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    saveState(); updateHeader();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.id === 'pin-input') {
      event.preventDefault();
      const button = state.parentPin ? document.querySelector('[data-action="unlock-parent"]') : document.querySelector('[data-action="setup-pin"]');
      if (button) button.click();
    }
    if (event.key === 'Escape') closeModal();
  });

  updateHeader();
  renderHome();
  renderTopics();
  renderGames();
  showRoute('home');

  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* Offline cache mavjud bo‘lmasa ham ilova ishlaydi. */ }));
  }

  window.SmartKids3D = { version: '1.0.0', getState: () => JSON.parse(JSON.stringify(state)) };
})();
