'use strict';

const $ = (id) => document.getElementById(id);
const sides = ['left', 'right'];
const sideNames = { left: 'Sol', right: 'Sağ', equal: 'Denge' };
const objects = [
  { id: 'pencil', name: 'Kalem', icon: '✏️', mass: 10 },
  { id: 'sponge', name: 'Sünger', icon: '🧽', mass: 20 },
  { id: 'eraser', name: 'Silgi', icon: '🧼', mass: 25 },
  { id: 'ball', name: 'Top', icon: '🎾', mass: 60 },
  { id: 'apple', name: 'Elma', icon: '🍎', mass: 150 },
  { id: 'stone', name: 'Taş', icon: '🪨', mass: 200 },
];
const weights = [5, 10, 20, 50, 100, 200, 500].map((mass) => ({
  id: 'w' + mass, name: mass + ' g', mass, isWeight: true,
}));
const catalog = Object.fromEntries([...objects, ...weights].map((item) => [item.id, item]));

const chapters = [
  { id: 'market', title: 'Pazar', label: 'Pazar', icon: '🧺', rank: 'Çırak' },
  { id: 'toys', title: 'Oyuncak ve kırtasiye', label: 'Oyuncakçı', icon: '🧸', rank: 'Kalfa' },
  { id: 'cargo', title: 'Kargo merkezi', label: 'Kargo', icon: '🚚', rank: 'Usta' },
];
const rounds = [
  {
    type: 'balance', title: 'Elma siparişi', icon: '🍎',
    story: 'Pazarcı ilk elmasını tartmanı istiyor. Siparişi dengeleyerek hazırla!',
    left: ['apple'], right: [], target: 2, hint: '150 g oluşturmak için 100 g ile 50 g kullanabilirsin.',
  },
  {
    type: 'predict', title: 'Sünger mi, silgi mi?', icon: '🧽',
    story: 'Müşteri hangi nesnenin daha ağır olduğunu merak ediyor.',
    left: ['sponge'], right: ['eraser'],
  },
  {
    type: 'balance', title: 'Fazladan kütle', icon: '🪨',
    story: 'Taşın tartımında bir hata yapılmış. Fazla kütleyi teraziden çıkar!',
    left: ['stone'], right: ['w100', 'w50', 'w50', 'w20'], target: 1,
    hint: 'Sağ kefede 220 g var. 200 g kalması için kaç gram çıkarmalısın?',
  },
  {
    type: 'mystery', title: 'Anahtarlığın sırrı', icon: '🔑',
    story: 'Anahtarlığın etiketi kaybolmuş. Kütlesini bulup etiketi hazırla.',
    mass: 35, right: [], target: 9, hint: 'Anahtarlık 20 g ile 50 g arasında. Küçük kütleleri birleştir.',
  },
  {
    type: 'predict', title: 'Çok olan ağır mı?', icon: '✏️',
    story: 'Üç kalem ve bir top var. Hangi kefe aşağı inecek?',
    left: ['pencil', 'pencil', 'pencil'], right: ['ball'],
  },
  {
    type: 'mystery', title: 'Oyuncak araba', icon: '🚗',
    story: 'Oyuncakçı, arabayı paketlemeden önce kütlesini öğrenmek istiyor.',
    mass: 75, right: [], target: 10, hint: 'Arabanın kütlesi 50 g ile 100 g arasında.',
  },
  {
    type: 'balance', title: 'İkili paket', icon: '🎁',
    story: 'Elma ve silgi aynı pakete konmuş. Başlanmış tartımı tamamla.',
    left: ['apple', 'eraser'], right: ['w100', 'w50'], target: 2,
    hint: 'Sol kefe 175 g, sağ kefe 150 g. Sağ kefeye 25 g ekle.',
  },
  {
    type: 'mystery', title: 'Kalem kutusu', icon: '🎒',
    story: 'Kırtasiyedeki kalem kutusunu tart ve ikinci bölümü tamamla.',
    mass: 125, right: [], target: 10, hint: 'Kalem kutusu 100 g ile 150 g arasında.',
  },
  {
    type: 'predict', title: 'Kargo kontrolü', icon: '📦',
    story: 'Kargo merkezinde iki ölçü kütlesi karşılaştırılıyor. Önce sonucu tahmin et.',
    left: ['w100'], right: ['w50'],
  },
  {
    type: 'mystery', title: 'Kitap gönderisi', icon: '📗',
    story: 'Kitabı tart. Kargo görevlisi doğru kütle etiketini bekliyor.',
    mass: 350, right: [], target: 10, hint: 'Kitabın kütlesi 200 g ile 500 g arasında.',
  },
  {
    type: 'predict', title: 'Son denge kontrolü', icon: '⚖️',
    story: 'Bir kefe taşla, diğer kefe dört ölçü kütlesiyle dolu. Sonucu tahmin et.',
    left: ['stone'], right: ['w50', 'w50', 'w50', 'w50'],
  },
  {
    type: 'mystery', title: 'Büyük un paketi', icon: '📦',
    story: 'Son gönderi hazır! Paketi tart ve Terazi Ustası rozetini kazan.',
    mass: 1000, right: [], target: 8, hint: 'İki tane 500 g kütleyi birleştirmeyi dene. 1000 g, 1 kg eder.',
  },
];

const free = { left: [], right: [], side: 'left' };
const game = { index: 0, right: [], choice: null, moves: 0, misses: 0, hintUsed: false, feedback: '', earned: [], done: false };
let mode = 'game';

const massOf = (items) => items.reduce((total, item) => total + item.mass, 0);
const massText = (mass) => mass + ' g' + (mass === 1000 ? ' (1 kg)' : '');
const direction = (left, right) => left === right ? 'equal' : left > right ? 'left' : 'right';
const currentRound = () => rounds[game.index];
const roundSolved = () => game.earned.length > game.index;
const gameTotal = () => game.earned.reduce((total, stars) => total + stars, 0);
const bestScoreKey = 'terazi-ustasi-record';

function contentsForMode() {
  if (mode === 'free') return { left: free.left.map((id) => catalog[id]), right: free.right.map((id) => catalog[id]) };
  const round = currentRound();
  if (round.type === 'mystery') {
    return { left: [{ name: round.title, icon: round.icon, mass: round.mass, id: 'mystery', unknown: !roundSolved() }], right: game.right.map((id) => catalog[id]) };
  }
  return { left: round.left.map((id) => catalog[id]), right: game.right.map((id) => catalog[id]) };
}

function playWeightSound(delta) {
  const { left, right } = contentsForMode();
  const leftMass = massOf(left);
  TeraziSound.play(leftMass > 0 && leftMass === massOf(right) ? 'balance' : delta > 0 ? 'add' : 'remove');
}

function changeWeight(id, delta) {
  if (mode !== 'game' || currentRound().type === 'predict' || roundSolved()) return;
  if (delta > 0) {
    if (game.right.length >= 20) return;
    game.right.push(id);
  } else {
    const index = game.right.lastIndexOf(id);
    if (index === -1) return;
    game.right.splice(index, 1);
  }
  game.moves++;
  game.feedback = '';
  render();
  playWeightSound(delta);
}

function makeFreeShelf(container, items) {
  for (const item of items) {
    const button = document.createElement('button');
    button.className = 'shelf-item';
    button.type = 'button';
    button.dataset.add = item.id;
    if (item.isWeight) button.dataset.weight = item.id;
    button.setAttribute('aria-label', item.isWeight ? item.mass + ' gram ekle' : item.name + ', ' + item.mass + ' gram ekle');
    if (item.isWeight) {
      button.innerHTML = '<span class="weight-icon" aria-hidden="true">' + item.mass + '</span><span>' + item.name + '</span>';
    } else {
      button.innerHTML = '<span class="shelf-icon" aria-hidden="true">' + item.icon + '</span><span>' + item.name + '</span><span class="shelf-mass">' + massText(item.mass) + '</span>';
    }
    button.addEventListener('click', () => {
      if (mode !== 'free' || free[free.side].length >= 20) return;
      free[free.side].push(item.id);
      render();
      playWeightSound(1);
    });
    container.appendChild(button);
  }
}

function makeGameShelf() {
  for (const item of weights) {
    const tile = document.createElement('div');
    tile.className = 'game-weight';
    tile.dataset.weight = item.id;
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'weight-add';
    add.dataset.add = item.id;
    add.setAttribute('aria-label', item.mass + ' gram ekle');
    add.innerHTML = '<span class="weight-icon" aria-hidden="true">' + item.mass + '</span><strong>+' + item.mass + ' g</strong>';
    enableWeightDrag(add, item);
    const counter = document.createElement('div');
    counter.className = 'weight-counter';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.dataset.subtract = item.id;
    remove.setAttribute('aria-label', item.mass + ' gram çıkar');
    remove.textContent = '−';
    remove.addEventListener('click', () => changeWeight(item.id, -1));
    const count = document.createElement('span');
    count.className = 'weight-count';
    count.textContent = '0 adet';
    counter.append(remove, count);
    tile.append(add, counter);
    $('mission-weights').appendChild(tile);
  }
}

function enableWeightDrag(button, item) {
  const scene = $('scale-scene');
  let pointer = null;
  let ghost = null;
  let suppressClick = false;

  function overRightPan(event) {
    const bounds = scene.getBoundingClientRect();
    return event.clientX > bounds.left + bounds.width / 2 && event.clientX < bounds.right
      && event.clientY > bounds.top && event.clientY < bounds.bottom;
  }

  button.addEventListener('click', () => {
    if (!suppressClick) changeWeight(item.id, 1);
    suppressClick = false;
  });
  button.addEventListener('pointerdown', (event) => {
    if (button.disabled || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (!ghost && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 8) {
      ghost = document.createElement('div');
      ghost.className = 'weight-ghost';
      ghost.dataset.weight = item.id;
      ghost.textContent = item.name;
      document.body.appendChild(ghost);
      scene.classList.add('weight-dragging');
    }
    if (!ghost) return;
    event.preventDefault();
    ghost.style.left = event.clientX + 'px';
    ghost.style.top = event.clientY + 'px';
    scene.classList.toggle('weight-over', overRightPan(event));
  });
  function finish(event, cancelled = false) {
    if (!pointer || pointer.id !== event.pointerId) return;
    pointer = null;
    if (!ghost) return;
    ghost.remove();
    ghost = null;
    scene.classList.remove('weight-dragging', 'weight-over');
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 100);
    if (!cancelled && overRightPan(event)) changeWeight(item.id, 1);
  }
  button.addEventListener('pointerup', (event) => finish(event));
  button.addEventListener('pointercancel', (event) => finish(event, true));
  button.addEventListener('lostpointercapture', (event) => finish(event, true));
}

function renderLoad(side, items) {
  const load = $('load-' + side);
  load.replaceChildren();
  for (const item of items.slice(0, 3)) {
    const token = document.createElement('span');
    token.className = item.isWeight ? 'pan-weight' : 'pan-object';
    token.textContent = item.isWeight ? item.mass : item.icon;
    if (item.isWeight) token.dataset.weight = item.id;
    load.appendChild(token);
  }
  if (items.length > 3) {
    const more = document.createElement('span');
    more.className = 'more-load';
    more.textContent = '+' + (items.length - 3);
    load.appendChild(more);
  }
}

function canEdit(side) {
  return mode === 'free' || (mode === 'game' && currentRound().type !== 'predict' && side === 'right' && !roundSolved());
}

function renderList(side, items) {
  const list = $('list-' + side);
  const focused = document.activeElement?.dataset.remove;
  const restoreFocus = list.contains(document.activeElement);
  list.replaceChildren();
  $('clear-' + side).hidden = !canEdit(side) || !items.length;
  if (!items.length) {
    const empty = document.createElement('span');
    empty.className = 'empty';
    empty.textContent = 'Boş';
    list.appendChild(empty);
  }
  const groups = new Map();
  for (const item of items) {
    if (!groups.has(item.id)) groups.set(item.id, { item, count: 0 });
    groups.get(item.id).count++;
  }
  for (const { item, count } of groups.values()) {
    const row = document.createElement('div');
    row.className = 'item-row';
    const name = document.createElement('span');
    const prefix = count > 1 ? count + ' × ' : '';
    name.textContent = prefix + (item.isWeight ? item.name : item.name + ' · ' + (item.unknown ? '? g' : massText(item.mass)));
    row.appendChild(name);
    if (canEdit(side)) {
      const remove = document.createElement('button');
      remove.className = 'remove';
      remove.type = 'button';
      remove.dataset.remove = item.id;
      remove.textContent = '−';
      remove.setAttribute('aria-label', sideNames[side] + ' kefeden bir ' + item.name + ' çıkar');
      remove.addEventListener('click', () => {
        if (mode === 'game') {
          changeWeight(item.id, -1);
        } else {
          const index = free[side].lastIndexOf(item.id);
          if (index === -1) return;
          free[side].splice(index, 1);
          render();
          playWeightSound(-1);
        }
      });
      row.appendChild(remove);
    }
    list.appendChild(row);
  }
  if (restoreFocus) {
    const next = Array.from(list.querySelectorAll('button')).find((button) => button.dataset.remove === focused)
      || list.querySelector('button')
      || document.querySelector(mode === 'free' ? '#free-weights button' : '#mission-weights button');
    next?.focus();
  }
}

function renderScale() {
  const { left, right } = contentsForMode();
  const leftMass = massOf(left);
  const rightMass = massOf(right);
  const waiting = mode === 'game' && currentRound().type === 'predict' && !roundSolved();
  const unknown = mode === 'game' && currentRound().type === 'mystery' && !roundSolved();
  const result = direction(leftMass, rightMass);
  const tilt = waiting || result === 'equal' ? 0 : result === 'left' ? -13 : 13;
  $('scale-scene').style.setProperty('--tilt', tilt + 'deg');
  $('scale-scene').dataset.balance = waiting ? 'waiting' : result;
  $('scale-scene').classList.toggle('balanced-game', mode === 'game' && !waiting && result === 'equal');
  renderLoad('left', left);
  renderLoad('right', right);
  $('mass-left').textContent = unknown || waiting ? '? g' : massText(leftMass);
  $('mass-right').textContent = waiting ? '? g' : massText(rightMass);
  const relation = waiting || unknown ? '?' : result === 'equal' ? '=' : result === 'left' ? '>' : '<';
  $('comparison').textContent = relation;
  $('comparison').setAttribute('aria-label', { '?': 'karşılaştırma gizli', '=': 'eşittir', '>': 'büyüktür', '<': 'küçüktür' }[relation]);
  const badge = $('scale-badge');
  badge.className = 'scale-badge' + (waiting ? ' waiting' : result === 'equal' ? '' : ' unequal');
  badge.textContent = waiting ? 'Terazi kilitli' : result === 'equal' ? 'Dengede' : sideNames[result] + ' kefe aşağıda';
  $('scale-message').textContent = waiting ? 'Tahminini seç, sonra terazinin hareketini izle.'
    : result === 'equal' ? (leftMass === 0 ? 'Kefeler boş ve terazi dengede.' : 'İki kefenin toplam kütlesi eşit!')
    : sideNames[result] + ' kefenin toplam kütlesi daha fazla.';
  renderList('left', left);
  renderList('right', right);
}

function renderFree() {
  document.querySelectorAll('[data-side]').forEach((button) => button.setAttribute('aria-pressed', button.dataset.side === free.side));
  document.querySelectorAll('#free-controls [data-add]').forEach((button) => {
    button.disabled = free[free.side].length >= 20;
  });
  $('reset-free').disabled = !free.left.length && !free.right.length;
}

function renderHud() {
  const chapterIndex = Math.floor(game.index / 4);
  const chapter = chapters[chapterIndex];
  $('chapter-icon').textContent = game.done ? '🏆' : chapter.icon;
  $('chapter-title').textContent = game.done ? 'Terazi Ustası' : chapter.title;
  $('chapter-label').textContent = game.done ? 'Macera tamamlandı' : 'Bölüm ' + (chapterIndex + 1) + ' / ' + chapters.length;
  $('game-score').textContent = gameTotal();
  $('game-progress').textContent = game.done ? rounds.length + ' / ' + rounds.length + ' görev tamamlandı' : 'Görev ' + (game.index + 1) + ' / ' + rounds.length;
  $('game-rank').textContent = game.done ? 'Terazi Ustası' : chapter.rank;
  $('level-trail').replaceChildren();
  for (const [chapterNumber, entry] of chapters.entries()) {
    const group = document.createElement('div');
    group.className = 'trail-world world-' + entry.id;
    if (chapterNumber === chapterIndex && !game.done) group.classList.add('active-world');
    const name = document.createElement('span');
    name.className = 'trail-name';
    name.textContent = entry.icon + ' ' + entry.label;
    const path = document.createElement('ol');
    path.className = 'trail-steps';
    path.setAttribute('aria-label', entry.title + ' görevleri');
    for (let index = chapterNumber * 4; index < (chapterNumber + 1) * 4; index++) {
      const step = document.createElement('li');
      step.className = 'level-step' + (index < game.earned.length ? ' complete' : index === game.index ? ' current' : '');
      step.setAttribute('aria-label', 'Görev ' + (index + 1) + (index < game.earned.length ? ', ' + game.earned[index] + ' yıldız' : index === game.index ? ', şu anki görev' : ', sıradaki görev'));
      if (index < game.earned.length) {
        step.textContent = '★';
        step.dataset.stars = game.earned[index];
      } else {
        step.textContent = index + 1;
      }
      path.appendChild(step);
    }
    group.append(name, path);
    $('level-trail').appendChild(group);
  }
}

function describeItems(items) {
  const groups = new Map();
  for (const item of items) {
    const name = item.isWeight ? item.name : item.name + ' (' + item.mass + ' g)';
    groups.set(name, (groups.get(name) || 0) + 1);
  }
  return Array.from(groups, ([name, count]) => (count > 1 ? count + ' × ' : '') + name).join(' + ');
}

function renderPrediction() {
  const { left, right } = contentsForMode();
  const result = direction(massOf(left), massOf(right));
  $('prediction-loads').replaceChildren();
  for (const [side, items] of [['left', left], ['right', right]]) {
    const reading = document.createElement('div');
    reading.className = 'prediction-load ' + side;
    const label = document.createElement('strong');
    label.textContent = sideNames[side] + ' kefe';
    const description = document.createElement('span');
    description.textContent = describeItems(items);
    reading.append(label, description);
    $('prediction-loads').appendChild(reading);
  }
  document.querySelectorAll('[data-prediction]').forEach((button) => {
    const choice = button.dataset.prediction;
    button.setAttribute('aria-pressed', choice === game.choice);
    button.disabled = roundSolved();
    button.classList.toggle('ok', roundSolved() && choice === result);
    button.classList.toggle('bad', roundSolved() && choice === game.choice && choice !== result);
  });
  $('test-prediction').disabled = !game.choice;
  $('test-prediction').hidden = roundSolved();
}

function renderMission() {
  const round = currentRound();
  $('mission-instruction').textContent = round.type === 'mystery'
    ? 'Sol kefedeki kütle gizli. Sağ kefeyi dengeleyerek paketin kütlesini bul.'
    : 'Ölçü kütlelerine dokun veya sağ kefeye sürükle. Dengeyi kurunca siparişi gönder.';
  $('move-count').textContent = game.moves;
  $('move-target').textContent = round.target;
  for (const tile of $('mission-weights').querySelectorAll('[data-weight]')) {
    const id = tile.dataset.weight;
    const count = game.right.filter((weight) => weight === id).length;
    tile.querySelector('.weight-count').textContent = count + ' adet';
    tile.querySelector('[data-add]').disabled = roundSolved() || game.right.length >= 20;
    tile.querySelector('[data-subtract]').disabled = roundSolved() || count === 0;
    tile.classList.toggle('loaded', count > 0);
  }
  $('remove-all').disabled = roundSolved() || !game.right.length;
  $('show-hint').disabled = game.hintUsed || roundSolved();
  $('game-hint').hidden = !game.hintUsed;
  $('game-hint').textContent = game.hintUsed ? round.hint : '';
  $('check-mission').hidden = roundSolved();
}

function render() {
  document.body.dataset.world = mode === 'game' ? chapters[Math.floor(game.index / 4)].id : mode;
  if (mode === 'model') return;
  const playing = mode === 'game';
  renderScale();
  $('game-hud').hidden = !playing;
  $('free-heading').hidden = playing;
  $('science-note').hidden = playing;
  $('free-controls').hidden = playing;
  $('game-order').hidden = !playing || game.done;
  $('predict-controls').hidden = !playing || game.done || currentRound().type !== 'predict';
  $('mission-controls').hidden = !playing || game.done || currentRound().type === 'predict';
  $('round-reward').hidden = !playing || !roundSolved() || game.done;
  $('finish-controls').hidden = !playing || !game.done;
  $('game-feedback').hidden = !playing || !game.feedback || roundSolved();
  $('game-feedback').textContent = game.feedback;
  $('game-feedback').className = 'result try';
  if (!playing) {
    renderFree();
    return;
  }
  renderHud();
  const round = currentRound();
  $('order-type').textContent = { balance: '⚖️ Denge görevi', mystery: '🔎 Gizemli kütle', predict: '💭 Tahmin görevi' }[round.type];
  $('order-icon').textContent = round.icon;
  $('order-title').textContent = round.title;
  $('order-story').textContent = round.story;
  if (round.type === 'predict') renderPrediction();
  else renderMission();

  if (roundSolved()) {
    const stars = game.earned[game.index];
    $('reward-stars').replaceChildren();
    $('reward-stars').setAttribute('aria-label', '3 yıldızdan ' + stars + ' yıldız kazandın');
    for (let index = 0; index < 3; index++) {
      const star = document.createElement('span');
      star.className = index < stars ? 'earned-star' : 'empty-star';
      star.textContent = index < stars ? '★' : '☆';
      $('reward-stars').appendChild(star);
    }
    $('reward-heading').textContent = round.type === 'predict' && stars === 1 ? 'Sonucu keşfettin!' : 'Görev tamamlandı!';
    $('reward-text').textContent = game.feedback;
    $('next-round').textContent = game.index === rounds.length - 1 ? 'Rozetimi al →' : (game.index + 1) % 4 === 0 ? 'Yeni bölüme geç →' : 'Sonraki görev →';
  }
  if (game.done) {
    $('finish-heading').textContent = 'Terazi Ustası oldun!';
    $('finish-text').textContent = '12 görevi tamamladın ve ' + gameTotal() + ' / 36 yıldız kazandın.';
    $('finish-best').textContent = 'En iyi skorun ' + IK.store.get(bestScoreKey, gameTotal()) + ' / 36 ⭐';
  }
}

function startRound(index) {
  game.index = index;
  game.right = [...currentRound().right];
  game.choice = null;
  game.moves = 0;
  game.misses = 0;
  game.hintUsed = false;
  game.feedback = '';
  render();
}

function completeRound(stars, message, correct = true) {
  if (roundSolved()) return;
  game.earned.push(stars);
  game.feedback = message;
  render();
  const chapterComplete = (game.index + 1) % 4 === 0;
  if (chapterComplete) IK.confetti();
  if (correct) {
    const encouragements = ['Harika!', 'Aferin, çok iyi!', 'Süpersin!', 'İşte bu!', 'Mükemmel!'];
    const newChapter = chapterComplete && game.index < rounds.length - 1;
    TeraziSound.play(newChapter ? 'chapter' : 'success', newChapter ? 'Harika, bir bölümü daha tamamladın!' : encouragements[game.index % encouragements.length]);
  } else {
    TeraziSound.play('retry');
  }
  $('round-reward').scrollIntoView({ block: 'nearest' });
  $('next-round').focus({ preventScroll: true });
}

function setMode(next) {
  if (next !== mode) TeraziSound.stop();
  mode = next;
  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.classList.toggle('active', button.dataset.mode === mode);
    button.setAttribute('aria-pressed', button.dataset.mode === mode);
  });
  $('virtual').hidden = mode === 'model';
  $('model').hidden = mode !== 'model';
  render();
  window.scrollTo({ top: 0 });
}

function clearGamePan() {
  if (mode !== 'game' || !canEdit('right') || !game.right.length) return;
  game.moves += game.right.length;
  game.right = [];
  game.feedback = '';
  render();
  TeraziSound.play('remove');
}

document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
document.querySelectorAll('[data-side]').forEach((button) => button.addEventListener('click', () => {
  free.side = button.dataset.side;
  renderFree();
  TeraziSound.play('select');
}));
for (const side of sides) {
  $('clear-' + side).addEventListener('click', () => {
    if (!canEdit(side)) return;
    if (mode === 'game') clearGamePan();
    else {
      free[side] = [];
      render();
      playWeightSound(-1);
    }
    const shelf = mode === 'free' ? $('free-weights') : $('mission-weights');
    shelf.querySelector('button')?.focus();
  });
}
$('reset-free').addEventListener('click', () => {
  free.left = [];
  free.right = [];
  render();
  TeraziSound.play('remove');
});
$('remove-all').addEventListener('click', clearGamePan);
$('show-hint').addEventListener('click', () => {
  if (roundSolved()) return;
  game.hintUsed = true;
  render();
  TeraziSound.play('hint');
});
document.querySelectorAll('[data-prediction]').forEach((button) => button.addEventListener('click', () => {
  if (roundSolved()) return;
  game.choice = button.dataset.prediction;
  renderPrediction();
  TeraziSound.play('select');
}));
$('test-prediction').addEventListener('click', () => {
  if (!game.choice || roundSolved()) return;
  const { left, right } = contentsForMode();
  const l = massOf(left);
  const r = massOf(right);
  const result = direction(l, r);
  const correct = game.choice === result;
  const explanation = result === 'equal' ? 'İki kefe eşit kütlede.' : sideNames[result] + ' kefe daha ağır ve aşağı indi.';
  completeRound(correct ? 3 : 1, (correct ? 'Doğru tahmin! ' : 'Şimdi sonucu biliyorsun. ') + 'Sol ' + massText(l) + ', sağ ' + massText(r) + '. ' + explanation, correct);
});
$('check-mission').addEventListener('click', () => {
  if (roundSolved()) return;
  const { left, right } = contentsForMode();
  const l = massOf(left);
  const r = massOf(right);
  if (l !== r) {
    game.misses++;
    game.feedback = l > r ? 'Sipariş henüz dengede değil. Sağ kefeye biraz daha kütle ekle.' : 'Sağ kefe fazla ağır. Bir kütleyi çıkar veya küçüğüyle değiştir.';
    render();
    TeraziSound.play('retry');
    return;
  }
  const round = currentRound();
  const stars = game.moves <= round.target && !game.hintUsed && game.misses === 0 ? 3
    : game.moves <= round.target + 4 && game.misses <= 1 ? 2 : 1;
  completeRound(stars, 'Sipariş hazır! Kütle ' + massText(l) + '. ' + game.moves + ' hamlede dengeyi kurdun.');
});
$('next-round').addEventListener('click', () => {
  if (!roundSolved() || game.done) return;
  if (game.index === rounds.length - 1) {
    game.done = true;
    IK.store.set(bestScoreKey, Math.max(gameTotal(), Number(IK.store.get(bestScoreKey, 0)) || 0));
    render();
    TeraziSound.play('finish', 'Tebrikler, terazi ustası oldun!');
    $('finish-controls').scrollIntoView({ block: 'nearest' });
    $('restart').focus({ preventScroll: true });
  } else {
    startRound(game.index + 1);
    window.scrollTo({ top: 0 });
    const first = currentRound().type === 'predict' ? document.querySelector('[data-prediction]') : $('mission-weights').querySelector('button');
    first?.focus({ preventScroll: true });
  }
});
$('restart').addEventListener('click', () => {
  TeraziSound.stop();
  game.earned = [];
  game.done = false;
  startRound(0);
  window.scrollTo({ top: 0 });
});
$('continue').addEventListener('click', () => setMode('model'));

makeFreeShelf($('object-shelf'), objects);
makeFreeShelf($('free-weights'), weights);
makeGameShelf();
startRound(0);
setMode('game');

// Maketle yapılan deneylerin gözlem günlüğü.
const modelTasks = [
  { title: 'Eşit sayıda kapak', instruction: 'Sol kefeye 2, sağ kefeye 2 aynı tür kapak koy.' },
  { title: 'Bir kefe daha ağır', instruction: 'Sol kefeye 4, sağ kefeye 2 aynı tür kapak koy.' },
  { title: 'Büyük mü, ağır mı?', instruction: 'Sol kefeye büyük bir sünger, sağ kefeye küçük bir silgi koy.' },
  { title: 'Kapaklarla kütle ölçümü', instruction: 'Sol kefeye silgi koy. Sağ kefeye tek tek aynı tür kapak ekleyerek dengeye en yakın durumu bul.', count: true },
];
const observedChoices = [
  ['', 'Seçiniz'], ['left', 'Sol kefe aşağı indi'], ['equal', 'Dengede kaldı'], ['right', 'Sağ kefe aşağı indi'],
];
const saved = IK.store.get('model-observations', {}) || {};
const modelState = {
  ready: saved.ready === true,
  reflection: typeof saved.reflection === 'string' ? saved.reflection : '',
  tasks: modelTasks.map((_, index) => ({ ...saved.tasks?.[index] })),
};

function makeSelect(label, key, index) {
  const wrapper = document.createElement('label');
  wrapper.textContent = label;
  const select = document.createElement('select');
  select.dataset.key = key;
  select.dataset.index = index;
  for (const [value, text] of observedChoices) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    select.appendChild(option);
  }
  wrapper.appendChild(select);
  return wrapper;
}

function makeCount(label, key, index) {
  const wrapper = document.createElement('label');
  wrapper.textContent = label;
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.placeholder = 'Kapak sayısı';
  input.dataset.key = key;
  input.dataset.index = index;
  wrapper.appendChild(input);
  return wrapper;
}

for (const [index, task] of modelTasks.entries()) {
  const card = document.createElement('article');
  card.className = 'ik-card observation';
  const heading = document.createElement('h3');
  heading.textContent = (index + 1) + '. ' + task.title;
  const instruction = document.createElement('p');
  instruction.textContent = task.instruction;
  card.append(heading, instruction);
  if (task.count) {
    card.append(makeCount('Tahminim kaç kapak?', 'guessCount', index), makeCount('Gözlemim kaç kapak?', 'actualCount', index));
  } else {
    card.appendChild(makeSelect('Tahminim', 'guess', index));
  }
  card.appendChild(makeSelect('Terazinin son durumu', 'observation', index));
  $('observations').appendChild(card);
}

const modelFields = Array.from($('observations').querySelectorAll('[data-key]'));

function saveModel() {
  IK.store.set('model-observations', modelState);
  const count = modelState.tasks.filter((task, index) => {
    if (!task.observation) return false;
    if (!modelTasks[index].count) return !!task.guess;
    return task.guessCount != null && task.guessCount !== '' && task.actualCount != null && task.actualCount !== '';
  }).length;
  $('model-completion').textContent = count === modelTasks.length
    ? 'Dört gözlemi de kaydettin. Sonuçlarını arkadaşlarınla karşılaştır!'
    : count + ' / ' + modelTasks.length + ' gözlem kaydedildi. Kayıtlar bu tarayıcıda saklanır.';
}

function restoreModel() {
  $('model-ready').checked = modelState.ready;
  $('reflection').value = modelState.reflection;
  for (const field of modelFields) field.value = modelState.tasks[Number(field.dataset.index)][field.dataset.key] ?? '';
  saveModel();
}

for (const field of modelFields) {
  field.addEventListener('change', () => {
    const task = modelState.tasks[Number(field.dataset.index)];
    task[field.dataset.key] = field.validity.valid ? field.value : '';
    if (!field.validity.valid) field.value = '';
    saveModel();
  });
}
$('model-ready').addEventListener('change', () => { modelState.ready = $('model-ready').checked; saveModel(); });
$('reflection').addEventListener('input', () => { modelState.reflection = $('reflection').value; saveModel(); });
$('clear-model').addEventListener('click', () => {
  if (!window.confirm('Maket deneyindeki bütün gözlemleri temizlemek istiyor musun?')) return;
  modelState.ready = false;
  modelState.reflection = '';
  modelState.tasks = modelTasks.map(() => ({}));
  restoreModel();
});
$('print-model').addEventListener('click', () => window.print());
restoreModel();
