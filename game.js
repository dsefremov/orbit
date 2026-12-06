(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const canvas = byId('game-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cover = byId('cover');
  const coverTitle = byId('cover-title');
  const coverDescription = byId('cover-description');
  const playButton = byId('play-button');
  const restartButton = byId('restart-button');
  const pauseButton = byId('pause-button');
  const audioButton = byId('audio-button');
  const scoreElement = byId('score');
  const bestElement = byId('best-score');
  const coinElement = byId('coin-count');
  const stateElement = byId('game-state');
  const storeDialog = byId('store-dialog');

  const modes = {
    classic: { label: 'Классика', speed: 25, acceleration: 0.065, maxSpeed: 43, spacing: 34 },
    fast: { label: 'Турбо', speed: 34, acceleration: 0.08, maxSpeed: 54, spacing: 38 },
    focus: { label: 'Практика', speed: 20, acceleration: 0.04, maxSpeed: 32, spacing: 38 },
  };
  const hazardPatterns = {
    gap: ['gap', 'gate', 'laser'],
    laser: ['laser', 'gap', 'gate'],
    gate: ['gate', 'laser', 'gap'],
  };
  const tracks = {
    orbit: { name: 'Орбита', length: 420, bend: 2.45, period: 43, hill: 8, sky: '#202822', road: '#303632', rail: '#b8f34e', hazards: hazardPatterns.gap },
    canyon: { name: 'Красный каньон', length: 520, bend: 2.9, period: 32, hill: 10, sky: '#482a30', road: '#493537', rail: '#ffc480', hazards: hazardPatterns.laser },
    glacier: { name: 'Ледяной хребет', length: 620, bend: 1.65, period: 56, hill: 12, sky: '#233747', road: '#334656', rail: '#8de6ff', hazards: hazardPatterns.gate },
    twilight: { name: 'Сумеречный перевал', length: 680, bend: 2.4, period: 38, hill: 13, sky: '#372748', road: '#44354d', rail: '#e9b3ff', hazards: hazardPatterns.gap },
    dunes: { name: 'Золотые дюны', length: 740, bend: 1.9, period: 50, hill: 14, sky: '#443722', road: '#494132', rail: '#f6df82', hazards: hazardPatterns.gate },
    lagoon: { name: 'Бирюзовая лагуна', length: 800, bend: 3, period: 43, hill: 12, sky: '#154340', road: '#284646', rail: '#5affd4', hazards: hazardPatterns.laser },
    basalt: { name: 'Базальтовый уступ', length: 860, bend: 2.8, period: 33, hill: 15, sky: '#3e222a', road: '#483037', rail: '#ff9caf', hazards: hazardPatterns.gap },
    storm: { name: 'Грозовой фронт', length: 920, bend: 2.7, period: 39, hill: 16, sky: '#242e50', road: '#343b55', rail: '#aebeff', hazards: hazardPatterns.gate },
    corona: { name: 'Солнечная корона', length: 980, bend: 3.2, period: 36, hill: 16, sky: '#523225', road: '#523c34', rail: '#ffc19a', hazards: hazardPatterns.laser },
    zenith: { name: 'Зенит', length: 1060, bend: 3.35, period: 35, hill: 17, sky: '#302747', road: '#383445', rail: '#f1f0a8', hazards: hazardPatterns.gate },
  };
  // Opening of Beethoven's Adagio sostenuto, arranged for synthesized piano.
  // Each half-bar supplies a bass octave, a repeating triplet and an optional melody note.
  const moonlight = [
    [37, [56, 61, 64]], [37, [56, 61, 64]],
    [35, [56, 61, 64]], [35, [56, 61, 64]],
    [33, [57, 61, 64]], [30, [57, 62, 66]],
    [32, [56, 60, 66]], [32, [56, 61, 64]],
    [32, [56, 59, 62]], [32, [56, 60, 62]],
    [37, [56, 61, 64], 68], [37, [56, 61, 64], 68],
    [35, [56, 61, 64], 68], [35, [56, 61, 64], 68],
    [33, [57, 61, 64], 69], [30, [57, 62, 66], 66],
  ];
  const profileForm = byId('profile-form');
  const playerNameInput = byId('player-name');
  const profileName = byId('profile-name');
  const totalsElement = byId('profile-totals');
  const courseSelect = byId('track-select');
  const paceElement = byId('pace-value');
  const terrainElement = byId('terrain-status');
  const passedElement = byId('passed-distance');
  const remainingElement = byId('remaining-distance');
  const progressBar = byId('track-progress');
  const skins = {
    lime: ['#f3ffa8', '#bdfe33', '#4b7812'],
    ice: ['#f2ffff', '#80e7ff', '#276987'],
    sunset: ['#fff0ad', '#ff9354', '#a74030'],
    plum: ['#fff0fc', '#de8bff', '#683787'],
  };
  const lookAhead = 148;
  const collisionDistance = 1.3;
  const jumpDuration = 0.69;
  const obstacleHeight = { barrier: 0.64, block: 1.19 };
  const trackHalfWidth = 1.5;
  const idleTitle = coverTitle?.innerHTML;
  const idleDescription = coverDescription?.innerHTML;
  const idlePlayText = playButton?.innerHTML;
  const mountains = [
    [[0, .50], [.09, .31], [.18, .46], [.28, .23], [.36, .44], [.42, .34], [.50, .51], [.60, .40], [.66, .29], [.72, .43], [.85, .26], [.92, .37], [1, .32]],
    [[0, .49], [.09, .40], [.17, .50], [.25, .38], [.32, .47], [.43, .43], [.52, .55], [.62, .48], [.73, .37], [.80, .50], [.90, .43], [1, .49]],
  ];

  let width = 1;
  let height = 1;
  let dpr = 1;
  let state = 'idle';
  let mode = 'classic';
  let levelIndex = 0;
  let rowSeed = 1;
  let boostZones = [];
  let onBoost = false;
  let track = 'orbit';
  let elapsed = 0;
  let nextNoteAt = 0;
  let musicNote = 0;
  let completed = false;
  let pendingTrack;
  let skin = 'lime';
  let distance = 0;
  let speed = modes.classic.speed;
  let lane = 0;
  let playerX = 0;
  let jumpTime = jumpDuration;
  let braking = false;
  let brakeUntil = 0;
  let nextRowAt = 0;
  let rowCount = 0;
  let rows = [];
  let previousSafeLane = 0;
  let coins = [];
  let coinCount = 0;
  let ballMarks;
  const initialMarks = Array.from({ length: 19 }, (_, index) => {
    const y = 1 - (2 * index + 1) / 19;
    const ring = Math.sqrt(1 - y * y);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    return [ring * Math.cos(angle), y, ring * Math.sin(angle)];
  });
  let lastFrame = 0;
  let needsRender = true;
  let touchStart;
  let audioContext;
  let audioEnabled = false;
  let musicGain;

  function readStorage(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem('vector-roll:' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem('vector-roll:' + key, JSON.stringify(value));
    } catch {
      // The game remains playable when browser storage is unavailable.
    }
  }

  function cleanName(value) {
    return typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/g, ' ').slice(0, 24) : '';
  }

  let playerName = cleanName(readStorage('player', ''));
  playerNameInput.value = playerName;

  function statisticsKey() {
    return playerName ? 'profile:' + playerName.toLowerCase() : 'guest-stats';
  }

  function loadStatistics() {
    const saved = readStorage(statisticsKey(), {});
    const legacyScores = playerName ? {} : readStorage('scores', {});
    return {
      runs: saved.runs || 0,
      finishes: saved.finishes || 0,
      coins: saved.coins || 0,
      scores: saved.scores || legacyScores || {},
    };
  }

  let statistics = loadStatistics();

  function renderProfile() {
    profileName.textContent = playerName || 'Гость';
    const values = [statistics.runs, statistics.finishes, statistics.coins];
    [...totalsElement.querySelectorAll('dd')].forEach((value, index) => {
      value.textContent = values[index];
    });
  }

  const storedSkin = readStorage('skin', 'lime');
  skin = Object.hasOwn(skins, storedSkin) ? storedSkin : 'lime';
  const storedMode = readStorage('mode', 'classic');
  mode = Object.hasOwn(modes, storedMode) ? storedMode : 'classic';

  const storedTrack = readStorage('track', 'orbit');
  track = Object.hasOwn(tracks, storedTrack) ? storedTrack : 'orbit';
  courseSelect.replaceChildren(...Object.entries(tracks).map(([id, course], index) =>
    new Option((index + 1) + '. ' + course.name + ' · ' + course.length + ' м', id)));
  courseSelect.value = track;
  audioEnabled = readStorage('audio', true) !== false;

  function recordKey(key) {
    return track + ':' + key;
  }

  function setHidden(element, hidden) {
    if (element) element.hidden = hidden;
  }

  function updateScore() {
    const score = Math.floor(distance);
    if (scoreElement) scoreElement.textContent = String(score).padStart(3, '0');
    if (bestElement) bestElement.textContent = String(Math.max(score, statistics.scores[recordKey(mode)] || 0)).padStart(3, '0');
    paceElement.textContent = Math.round(speed * 3.6) + ' км/ч';
    const grade = roadGrade(distance);
    terrainElement.textContent = onBoost ? 'Разгон' : grade > .08 ? 'Подъём' : grade < -.08 ? 'Спуск' : '';
    terrainElement.dataset.boost = String(onBoost);
    passedElement.textContent = score + ' м';
    remainingElement.textContent = Math.ceil(tracks[track].length - distance) + ' м';
    progressBar.max = tracks[track].length;
    progressBar.value = distance;
  }

  function renderLeaderboard() {
    const list = byId('leaderboard-list');
    if (!list) return;
    const scores = Object.entries(modes)
      .map(([key, config]) => ({ label: config.label, score: statistics.scores[recordKey(key)] || 0 }))
      .sort((a, b) => b.score - a.score);

    list.replaceChildren(...scores.map(({ label, score }, index) => {
      const row = document.createElement('li');
      const rank = document.createElement('span');
      const name = document.createElement('span');
      const value = document.createElement('strong');
      rank.className = 'rank';
      rank.textContent = String(index + 1).padStart(2, '0');
      name.textContent = label;
      value.textContent = score ? score + ' м' : '—';
      row.append(rank, name, value);
      return row;
    }));
  }

  function setButtonText(button, value, original) {
    if (!button) return;
    const label = button.querySelector('[data-label]');
    if (label) {
      label.textContent = value;
    } else if (original !== undefined) {
      button.innerHTML = original;
      const text = [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (text) text.textContent = ' ' + value + ' ';
      else button.append(document.createTextNode(value));
    } else {
      button.textContent = value;
    }
  }

  function setState(next) {
    state = next;
    syncMusicGain();
    needsRender = true;
    canvas.dataset.state = next;
    if (stateElement) stateElement.dataset.state = next;
    if (cover) cover.dataset.state = next;
    setHidden(cover, next === 'running');
    setHidden(playButton, next === 'running' || next === 'over');
    setHidden(restartButton, next !== 'over');
    const inRun = next === 'running' || next === 'paused';
    courseSelect.disabled = inRun;
    profileForm.querySelector('fieldset').disabled = inRun;
    if (pauseButton) {
      pauseButton.disabled = next === 'idle' || next === 'over';
      const pauseLabel = next === 'paused' ? 'Продолжить заезд' : 'Пауза';
      pauseButton.setAttribute('aria-label', pauseLabel);
      pauseButton.title = pauseLabel;
    }
    if (coverTitle && next === 'idle') coverTitle.innerHTML = idleTitle;
    if (coverDescription && next === 'idle') coverDescription.innerHTML = idleDescription;
    if (playButton && next === 'idle') playButton.innerHTML = idlePlayText;
    if (next === 'paused') {
      if (coverTitle) coverTitle.textContent = 'Пауза';
      if (coverDescription) coverDescription.textContent = 'Продолжите заезд, когда будете готовы.';
      setButtonText(playButton, 'Продолжить', idlePlayText);
    }
    if (next === 'over') {
      if (coverTitle) coverTitle.textContent = completed ? 'Финиш!' : 'Заезд завершён';
      const result = 'Дистанция — ' + Math.floor(distance) + ' м · Монеты — ' + coinCount;
      const upcoming = pendingTrack ? ' · Далее: ' + tracks[pendingTrack].name : completed ? ' · Последняя трасса пройдена' : '';
      if (coverDescription) coverDescription.textContent = result + upcoming;
      setButtonText(restartButton, pendingTrack ? 'Начать следующую трассу' : 'Играть снова');
    }
    if (stateElement) {
      const caption = stateElement.querySelector('[data-state-label]');
      if (caption) caption.textContent = { idle: 'Готовность', running: 'В заезде', paused: 'Пауза', over: 'Финиш' }[next];
    }
  }

  function createRow(at, obstacles) {
    rows.push({ at, obstacles, checked: false });
  }

  function resetRun() {
    levelIndex = courseSelect.selectedIndex;
    rowSeed = levelIndex + 1;
    const length = tracks[track].length;
    boostZones = [[87, 105], ...[.52, .77].map((part) => {
      const start = Math.round(length * part);
      return [start, start + 24];
    })];
    onBoost = false;
    distance = 0;
    elapsed = 0;
    nextNoteAt = 0;
    musicNote = 0;
    completed = false;
    speed = modes[mode].speed;
    lane = 0;
    playerX = 0;
    jumpTime = jumpDuration;
    braking = false;
    brakeUntil = 0;
    rowCount = 0;
    previousSafeLane = 0;
    rows = [];
    coinCount = 0;
    coinElement.textContent = '0';
    coins = [20, 27, 34, 41].map((at) => ({ at, lane: 0 }));
    ballMarks = initialMarks;
    createRow(43, [{ lane: -1, type: 'block' }]);
    createRow(76, [{ lane: 0, type: 'barrier' }]);
    tracks[track].hazards.forEach((type, index) => {
      const at = 115 + index * 36;
      createRow(at, [{ lane: 0, type }]);
      for (const offset of [-9, -3, 3]) coins.push({ at: at + offset, lane: -1 });
    });
    previousSafeLane = -1;
    nextRowAt = 225;
    updateScore();
  }

  function setTrack(next) {
    track = next;
    courseSelect.value = next;
    writeStorage('track', next);
    renderLeaderboard();
  }

  function startRun() {
    if (pendingTrack) setTrack(pendingTrack);
    pendingTrack = undefined;
    resetRun();
    setState('running');
    playTone(370, 0.13, 'sine');
  }

  function finishRun() {
    const score = Math.floor(distance);
    const key = recordKey(mode);
    statistics.runs += 1;
    statistics.coins += coinCount;
    if (completed) statistics.finishes += 1;
    statistics.scores[key] = Math.max(score, statistics.scores[key] || 0);
    writeStorage(statisticsKey(), statistics);
    renderProfile();
    renderLeaderboard();
    pendingTrack = completed ? Object.keys(tracks)[levelIndex + 1] : undefined;
    if (pendingTrack) writeStorage('track', pendingTrack);
    setState('over');
    if (completed) playTone(784, .34, 'sine', .075, 1.25);
    else playTone(123, .27, 'triangle');
  }

  function togglePause() {
    if (state === 'running') {
      braking = false;
      setState('paused');
    } else if (state === 'paused') {
      setState('running');
    }
  }

  function selectMode(next) {
    if (!Object.hasOwn(modes, next) || next === mode) return;
    if (state === 'running' || state === 'paused') finishRun();
    if (pendingTrack) {
      setTrack(pendingTrack);
      pendingTrack = undefined;
    }
    mode = next;
    writeStorage('mode', next);
    syncMode();
    resetRun();
    setState('idle');
  }

  function syncMode() {
    document.querySelectorAll('[data-mode]').forEach((button) => {
      const selected = button.dataset.mode === mode;
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-active', selected);
    });
    const label = byId('mode-label');
    if (label) label.textContent = modes[mode].label;
  }

  function syncSkin() {
    document.querySelectorAll('[data-skin]').forEach((button) => {
      const selected = button.dataset.skin === skin;
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-active', selected);
      const label = button.lastElementChild;
      if (label?.matches('span:not(.skin-preview)')) label.textContent = selected ? 'Выбрано' : 'Выбрать';
    });
  }

  function nextRandom() {
    rowSeed = (Math.imul(rowSeed, 1664525) + 1013904223) >>> 0;
    return rowSeed / 4294967296;
  }

  function nextRow() {
    const config = modes[mode];
    const difficulty = Math.min(1, nextRowAt / 1500 + levelIndex * .045);
    const lanes = [-1, 0, 1];
    const choices = lanes.filter((candidate) => (
      candidate !== previousSafeLane && Math.abs(candidate - previousSafeLane) <= 1
    ));
    const safeLane = nextRandom() < 0.72 ? choices[Math.floor(nextRandom() * choices.length)] : previousSafeLane;
    const otherLanes = lanes.filter((candidate) => candidate !== safeLane);
    const doubleChance = mode === 'focus' ? 0.17 : 0.35 + difficulty * 0.42;
    const occupied = nextRandom() < doubleChance
      ? otherLanes
      : [otherLanes[Math.floor(nextRandom() * otherLanes.length)]];
    const type = tracks[track].hazards[rowCount % 3];
    const obstacles = rowCount % 2 === 0
      ? [{ lane: otherLanes[0], type,
        direction: safeLane <= 0 ? 1 : -1 }]
      : occupied.map((occupiedLane) => ({ lane: occupiedLane, type: nextRandom() < .42 ? 'barrier' : 'block' }));
    if (obstacles[0].type === 'gate' && safeLane === 0) obstacles[0].fixedSide = true;
    const inBoostApproach = boostZones.some(([start, end]) => nextRowAt >= start - 8 && nextRowAt <= end + 12);
    if (!inBoostApproach) {
      createRow(nextRowAt, obstacles);
      for (const offset of [-9, -3, 3]) coins.push({ at: nextRowAt + offset, lane: safeLane });
      previousSafeLane = safeLane;
    }
    rowCount += 1;
    const rhythm = rowCount % 4 === 0 ? 6 : 0;
    nextRowAt += config.spacing + rhythm - 5 * difficulty;
  }

  function jumpHeight() {
    const progress = Math.min(1, jumpTime / jumpDuration);
    return 4 * progress * (1 - progress);
  }

  function hazardPhase() {
    return elapsed % 2.6;
  }

  function obstacleLane(obstacle) {
    if (obstacle.type !== 'gate') return obstacle.lane;
    const wave = .5 + .5 * Math.cos(elapsed * Math.PI);
    if (obstacle.fixedSide) return obstacle.lane * (.68 + .32 * wave);
    return (obstacle.direction || 1) * wave;
  }

  function hitsObstacle(obstacle, z) {
    const separation = Math.abs(obstacleLane(obstacle) - playerX);
    if (obstacle.type === 'gap') return Math.abs(z) <= 2 && separation < .46 && jumpHeight() < .48;
    if (obstacle.type === 'laser') return separation < .49 && hazardPhase() >= 1.55 && hazardPhase() < 2.25;
    if (obstacle.type === 'gate') return separation < .48;
    return separation < .49 && jumpHeight() < obstacleHeight[obstacle.type];
  }

  function hillPhase(at) {
    return at / 33 + levelIndex * .48 + .55;
  }

  function roadGrade(at) {
    return Math.cos(hillPhase(at)) * tracks[track].hill / 33;
  }

  function update(dt, now) {
    elapsed += dt;
    updateMusic();
    const config = modes[mode];
    const targetSpeed = Math.min(config.maxSpeed, config.speed + distance * config.acceleration);
    const brakeMultiplier = braking || now < brakeUntil ? 0.66 : 1;
    const onPad = boostZones.some(([start, end]) => distance >= start && distance < end);
    if (onPad && !onBoost) playTone(440, .24, 'sine', .05, 2);
    onBoost = onPad;
    const gradeMultiplier = 1 - roadGrade(distance) * .68;
    const terrainSpeed = targetSpeed * gradeMultiplier * (onBoost ? 1.36 : 1);
    speed += (terrainSpeed * brakeMultiplier - speed) * Math.min(1, dt * 5);
    const previousX = playerX;
    const previousDistance = distance;
    distance = Math.min(tracks[track].length, distance + speed * dt);
    playerX += (lane - playerX) * Math.min(1, dt * 16);
    jumpTime = Math.min(jumpTime + dt, jumpDuration);
    rotateBall((distance - previousDistance) * .38, (playerX - previousX) * 4.65);
    coins = coins.filter((coin) => {
      const z = coin.at - distance;
      if (z < -2.6) return false;
      if (Math.abs(z) > 2.6 || Math.abs(coin.lane - playerX) > .42 || jumpHeight() > .58) return true;
      coinCount += 1;
      coinElement.textContent = coinCount;
      playTone(988, .16, 'sine', .09, 1.12);
      playTone(1480, .14, 'sine', .055, 1, .045);
      return false;
    });
    rows = rows.filter((row) => row.at > distance - 19);
    while (nextRowAt < Math.min(distance + lookAhead + 15, tracks[track].length - 27)) nextRow();

    for (const row of rows) {
      if (row.checked || row.at - distance > (row.obstacles[0].type === 'gap' ? 2 : collisionDistance)) continue;

      const z = row.at - distance;
      const isGap = row.obstacles[0].type === 'gap';
      const collision = row.obstacles.some((obstacle) => hitsObstacle(obstacle, z));
      row.checked = !isGap || z < -2;
      if (collision) {
        finishRun();
        break;
      }
    }
    updateScore();
    if (state === 'running' && distance >= tracks[track].length) {
      completed = true;
      finishRun();
    }
  }

  function rotateBall(forward, sideways) {
    const forwardSin = Math.sin(forward);
    const forwardCos = Math.cos(forward);
    const sideSin = Math.sin(sideways);
    const sideCos = Math.cos(sideways);
    ballMarks = ballMarks.map(([x, y, z]) => {
      const rolledY = y * forwardCos - z * forwardSin;
      return [x * sideCos - rolledY * sideSin, x * sideSin + rolledY * sideCos, y * forwardSin + z * forwardCos];
    });
  }

  function layout() {
    const rect = canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, rect.width);
    const nextHeight = Math.max(1, rect.height);
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    needsRender = true;
  }

  function polygon(points, color, stroke, weight = 1) {
    ctx.beginPath();
    for (const [index, point] of points.entries()) {
      if (index === 0) ctx.moveTo(...point);
      else ctx.lineTo(...point);
    }
    ctx.closePath();
    if (color) {
      ctx.fillStyle = color;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = weight;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function line(a, b, color, weight) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function projection(z, x = 0) {
    const perspective = 25 / (z + 25);
    const horizon = height * 0.35;
    const course = tracks[track];
    const elevation = course.hill * (Math.sin(hillPhase(distance + z)) - Math.sin(hillPhase(distance)));
    const ground = horizon + height * (.46 - elevation * .017) * perspective;
    const laneWidth = Math.min(width * 0.238, height * 0.39);
    const span = laneWidth * perspective;
    const bend = Math.sin((distance + z) / course.period) - Math.sin(distance / course.period);
    return { x: width / 2 + (x + bend * course.bend) * span, y: ground, p: perspective, span };
  }

  function trackPoint(z, x) {
    const point = projection(z, x);
    return [point.x, point.y];
  }

  function renderBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#15191b');
    sky.addColorStop(0.35, tracks[track].sky);
    sky.addColorStop(0.59, '#151b18');
    sky.addColorStop(1, '#101510');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const center = height * .38;
    const haze = ctx.createRadialGradient(width / 2, center, 0, width / 2, center, Math.max(width, height) * 0.55);
    haze.addColorStop(0, 'rgba(126,161,75,.22)');
    haze.addColorStop(0.55, 'rgba(40,66,34,.10)');
    haze.addColorStop(1, 'rgba(11,14,12,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, width, height);

    for (const [index, ridge] of mountains.entries()) {
      polygon([...ridge.map(([x, y]) => [x * width, y * height]), [width, height], [0, height]],
        index === 0 ? '#1b231f' : '#171f1a');
    }

    for (let index = 0; index < 43; index += 1) {
      const x = ((index * 127 + 11) % 521) / 521 * width;
      const y = ((index * 37 + 13) % 211) / 211 * height * 0.41;
      ctx.fillStyle = index % 6 === 0 ? 'rgba(190,254,88,.35)' : 'rgba(190,205,186,.14)';
      ctx.fillRect(x, y, index % 6 === 0 ? 1.8 : 1, 1);
    }
  }

  function renderTrack() {
    const far = Math.min(lookAhead * 1.8, tracks[track].length - distance + 4);
    const near = -16;
    const trackGradient = ctx.createLinearGradient(0, height * 0.37, 0, height);
    trackGradient.addColorStop(0, '#252d25');
    trackGradient.addColorStop(1, tracks[track].road);
    const depths = Array.from({ length: 49 }, (_, index) => near + (far - near) * index / 48);
    const ribbon = (left, right, color) => polygon([
      ...depths.map((z) => trackPoint(z, left)),
      ...[...depths].reverse().map((z) => trackPoint(z, right)),
    ], color);
    const edge = (x, color, weight) => {
      ctx.beginPath();
      depths.forEach((z, index) => {
        const point = trackPoint(z, x);
        if (index === 0) ctx.moveTo(...point);
        else ctx.lineTo(...point);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    };
    ribbon(-trackHalfWidth, trackHalfWidth, trackGradient);

    for (const side of [-1, 1]) {
      ribbon(side * trackHalfWidth, side * 1.64, '#202819');
      edge(side * 1.55, 'rgba(173, 235, 78, .23)', 1);
      const rail = ctx.createLinearGradient(0, projection(far).y, 0, height);
      rail.addColorStop(0, '#57773e');
      rail.addColorStop(1, tracks[track].rail);
      ctx.save();
      ctx.shadowColor = '#a4f038';
      ctx.shadowBlur = 12;
      edge(side * trackHalfWidth, rail, 2.4);
      ctx.restore();
    }

    for (const [start, end] of boostZones) {
      const nearPad = Math.max(near, start - distance);
      const farPad = Math.min(far, end - distance);
      if (nearPad >= farPad) continue;
      const samples = Array.from({ length: 9 }, (_, i) => nearPad + (farPad - nearPad) * i / 8);
      polygon([
        ...samples.map((z) => trackPoint(z, -1.42)),
        ...samples.reverse().map((z) => trackPoint(z, 1.42)),
      ], 'rgba(24,125,155,.75)', '#79efff', 1.4);
      for (let at = start + 2; at < end - 2; at += 4) {
        const z = at - distance;
        if (z < near + 1 || z > far - 1) continue;
        for (const lane of [-1, 0, 1]) {
          const left = trackPoint(z - 1, lane - .27);
          const tip = trackPoint(z + 1, lane);
          const right = trackPoint(z - 1, lane + .27);
          const weight = Math.max(1.3, projection(z).span * .035);
          line(left, tip, '#a3faff', weight);
          line(tip, right, '#a3faff', weight);
        }
      }
    }

    const gridLength = 8.5;
    const offset = distance % gridLength;
    for (let step = 21; step >= -1; step -= 1) {
      const z = step * gridLength - offset;
      if (z < -15 || z > far) continue;
      const alpha = 0.06 + projection(z).p * 0.12;
      line(trackPoint(z, -trackHalfWidth), trackPoint(z, trackHalfWidth), 'rgba(203,221,188,' + alpha + ')', 1);
      for (const x of [-0.5, 0.5]) {
        line(trackPoint(z, x), trackPoint(Math.min(z + 4, far), x), 'rgba(214,234,201,' + (alpha + .12) + ')', 1.1);
      }
    }

    for (let step = 12; step >= 0; step -= 1) {
      const z = step * gridLength * 2 - distance % (gridLength * 2);
      if (z < -14 || z > far) continue;
      for (const side of [-1, 1]) {
        const marker = projection(z, side * 1.74);
        const size = Math.max(1, marker.span * .06);
        ctx.fillStyle = 'rgba(186,239,82,.61)';
        ctx.fillRect(marker.x - size / 2, marker.y - 1, size, Math.max(1, size / 3));
      }
    }
  }

  function renderGap(z, lane) {
    const corners = [
      trackPoint(z - 2, lane - .47), trackPoint(z - 2, lane + .47),
      trackPoint(z + 2, lane + .47), trackPoint(z + 2, lane - .47),
    ];
    polygon(corners, '#080a0c', '#ffc06c', 1.5);
    line(corners[0], corners[1], '#ffc06c', 3);
    line(corners[2], corners[3], '#ae693a', 2);
  }

  function renderLaser(z, lane) {
    const left = projection(z, lane - .45);
    const right = projection(z, lane + .45);
    const tall = left.span * .47;
    const phase = hazardPhase();
    const active = phase >= 1.55 && phase < 2.25;
    const warning = phase >= 1.02 && phase < 1.55;
    const color = active ? '#ff526e' : warning ? '#ffce67' : '#74d5bc';
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = active || warning ? 11 : 0;
    for (const point of [left, right]) {
      line([point.x, point.y], [point.x, point.y - tall], color, Math.max(2, point.span * .04));
    }
    if (active || warning) {
      if (warning) ctx.setLineDash([4, 4]);
      for (const fraction of [.25, .6, .95]) {
        line([left.x, left.y - tall * fraction], [right.x, right.y - tall * fraction], color, active ? 2 : 1);
      }
    }
    ctx.restore();
  }

  function renderFinish(z) {
    const left = projection(z, -1.51);
    const right = projection(z, 1.51);
    const tall = left.span * .68;
    const color = '#d9fa82';
    for (const point of [left, right]) {
      line([point.x, point.y], [point.x, point.y - tall], color, Math.max(2, point.span * .065));
    }
    line([left.x, left.y - tall], [right.x, right.y - tall], color, Math.max(3, left.span * .27));
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.max(8, left.span * .17) + 'px sans-serif';
    ctx.fillStyle = '#172416';
    ctx.fillText('ФИНИШ', (left.x + right.x) / 2, left.y - tall);
    ctx.restore();
    for (let tile = 0; tile < 12; tile += 1) {
      for (let row = 0; row < 2; row += 1) {
        const x = -1.5 + tile * .25;
        const depth = z + row * .68;
        polygon([trackPoint(depth, x), trackPoint(depth, x + .25),
          trackPoint(depth + .68, x + .25), trackPoint(depth + .68, x)],
        (tile + row) % 2 ? '#20272a' : '#eef6db');
      }
    }
  }

  function renderObstacle(z, obstacle) {
    if (z < -13 || z > lookAhead + 15) return;
    const lane = obstacleLane(obstacle);
    if (obstacle.type === 'laser') return renderLaser(z, lane);
    const near = projection(z - 1.65, lane);
    const far = projection(z + 1.65, lane);
    const gate = obstacle.type === 'gate';
    const block = obstacle.type === 'block' || gate;
    const nearWidth = near.span * (block ? .28 : .34);
    const farWidth = far.span * (block ? .28 : .34);
    const nearHeight = near.span * (block ? .43 : .15);
    const farHeight = far.span * (block ? .43 : .15);
    const a = [near.x - nearWidth, near.y];
    const b = [near.x + nearWidth, near.y];
    const c = [near.x + nearWidth, near.y - nearHeight];
    const d = [near.x - nearWidth, near.y - nearHeight];
    const e = [far.x - farWidth, far.y - farHeight];
    const f = [far.x + farWidth, far.y - farHeight];
    const g = [far.x + farWidth, far.y];
    const h = [far.x - farWidth, far.y];
    const edge = gate ? '#94daff' : block ? '#ff7b51' : '#ffba59';

    ctx.save();
    ctx.fillStyle = block ? 'rgba(255,73,43,.12)' : 'rgba(255,158,43,.11)';
    ctx.beginPath();
    ctx.ellipse(near.x, near.y, nearWidth * 1.43, nearHeight * .42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = edge;
    ctx.shadowBlur = Math.min(11, near.p * 7);
    polygon([d, e, f, c], block ? '#9c3d2c' : '#a95b25', edge, 1);
    polygon([a, h, e, d], block ? '#482721' : '#6a3b25', edge, 1);
    polygon([b, g, f, c], block ? '#482721' : '#6a3b25', edge, 1);
    polygon([a, b, c, d], block ? '#582c27' : '#744121', edge, 1);
    ctx.shadowBlur = 0;

    if (nearHeight > 5) {
      for (let stripe = 0; stripe < (block ? 3 : 4); stripe += 1) {
        const x = a[0] + nearWidth * (.22 + stripe * (block ? .52 : .4));
        const top = near.y - nearHeight * .68;
        const bottom = near.y - nearHeight * .22;
        line([x, bottom], [x + nearWidth * .19, top], edge, Math.max(1, nearWidth * .05));
      }
    }
    ctx.restore();
  }

  function renderBall() {
    const ground = projection(0, playerX);
    const radius = Math.max(8, Math.min(height * .056, ground.span * .215, 26));
    const elevation = jumpHeight() * radius * 2.6;
    const x = ground.x;
    const y = ground.y - radius - elevation;
    const [light, accent, dark] = skins[skin];

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, ground.y + 2, radius * (1.16 + elevation * .006), radius * .36, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 8, 3, .46)';
    ctx.fill();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 19;
    const fill = ctx.createRadialGradient(x - radius * .33, y - radius * .43, .5, x, y, radius);
    fill.addColorStop(0, light);
    fill.addColorStop(.52, accent);
    fill.addColorStop(1, dark);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = light;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.clip();

    for (const [markX, markY, depth] of ballMarks) {
      if (depth <= 0) continue;
      ctx.save();
      ctx.translate(x + markX * radius, y + markY * radius);
      ctx.rotate(Math.atan2(markY, markX));
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * .14 * depth, radius * .14, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 18, .64)';
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function renderCoin(z, lane) {
    const point = projection(z, lane);
    const radius = Math.max(2, point.span * .105);
    const y = point.y - radius * 2.3;
    const coinWidth = radius * (.26 + .74 * Math.abs(Math.cos(distance * .19 + z * .07)));
    ctx.save();
    ctx.shadowColor = '#ffbf42';
    ctx.shadowBlur = radius * .65;
    ctx.beginPath();
    ctx.ellipse(point.x, y, coinWidth, radius, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#d68d24';
    ctx.fill();
    ctx.strokeStyle = '#ffdc73';
    ctx.lineWidth = Math.max(1, radius * .17);
    ctx.stroke();
    line([point.x, y - radius * .43], [point.x, y + radius * .43], '#fff0ac', Math.max(1, coinWidth * .28));
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderBackground();
    renderTrack();
    for (const row of rows) {
      const z = row.at - distance;
      if (z < -13 || z > lookAhead + 15) continue;
      for (const obstacle of row.obstacles) {
        if (obstacle.type === 'gap') renderGap(z, obstacle.lane);
      }
    }
    const objects = rows.flatMap((row) => row.obstacles.filter(({ type }) => type !== 'gap').map((obstacle) => ({
      z: row.at - distance, obstacle,
    })));
    for (const coin of coins) objects.push({ z: coin.at - distance, coin });
    const finishZ = tracks[track].length - distance;
    if (finishZ <= lookAhead) objects.push({ z: finishZ, finish: true });
    objects.sort((a, b) => b.z - a.z);
    const draw = ({ z, obstacle, coin, finish }) => {
      if (finish) renderFinish(z);
      else if (obstacle) renderObstacle(z, obstacle);
      else if (z >= -2.6) renderCoin(z, coin.lane);
    };
    for (const object of objects) if (object.z >= 0) draw(object);
    renderBall();
    for (const object of objects) if (object.z < 0) draw(object);

    const vignette = ctx.createLinearGradient(0, height * .72, 0, height);
    vignette.addColorStop(0, 'rgba(10,12,10,0)');
    vignette.addColorStop(1, 'rgba(10,12,10,.36)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  function frame(now) {
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.033) : 0;
    lastFrame = now;
    if (state === 'running') {
      update(dt, now);
      needsRender = true;
    }
    if (needsRender) {
      render();
      needsRender = false;
    }
    requestAnimationFrame(frame);
  }

  function syncMusicGain() {
    if (!musicGain) return;
    musicGain.gain.setTargetAtTime(audioEnabled && state === 'running' ? 1 : 0, audioContext.currentTime, .02);
  }

  function updateMusic() {
    if (!audioEnabled || elapsed < nextNoteAt || audioContext?.state !== 'running') return;
    const step = musicNote % 6;
    const [bass, harmony, melody] = moonlight[Math.floor(musicNote / 6) % moonlight.length];
    playPiano(harmony[step % 3], 1.15, .043);
    if (step === 0) {
      playPiano(bass, 1.8, .045);
      playPiano(bass + 12, 1.5, .033);
      if (melody) playPiano(melody, .85, .052);
    }
    musicNote += 1;
    nextNoteAt = elapsed + .29;
  }

  function playPiano(note, duration, volume) {
    const frequency = 440 * 2 ** ((note - 69) / 12);
    const start = audioContext.currentTime;
    for (const [multiple, strength, decay] of [[1, 1, duration], [2, .28, duration * .54], [3, .11, duration * .31]]) {
      const oscillator = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      oscillator.frequency.value = frequency * multiple;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume * strength, start + .009);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + decay);
      oscillator.connect(envelope).connect(musicGain);
      oscillator.start(start);
      oscillator.stop(start + decay);
    }
  }

  function playTone(frequency, length, waveform = 'sine', volume = .055, endPitch = .7, delay = 0) {
    if (!audioEnabled) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audioContext ||= new Audio();
      if (audioContext.state === 'suspended') void audioContext.resume().catch(() => {});
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      if (!musicGain) {
        musicGain = audioContext.createGain();
        musicGain.connect(audioContext.destination);
        syncMusicGain();
      }
      const now = audioContext.currentTime + delay;
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * endPitch, now + length);
      gain.gain.setValueAtTime(.001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + .012);
      gain.gain.exponentialRampToValueAtTime(.001, now + length);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + length);
    } catch {
      // Audio is optional when unavailable on the device.
    }
  }

  function direction(action, held = false) {
    if (state !== 'running') return;
    if (action === 'left' || action === 'right') {
      lane = Math.max(-1, Math.min(1, lane + (action === 'left' ? -1 : 1)));
    } else if (action === 'up' && jumpTime >= jumpDuration) {
      jumpTime = 0;
      playTone(285, .11, 'sine');
    } else if (action === 'down') {
      braking = held;
      if (!held) brakeUntil = performance.now() + 390;
    }
  }

  const keyActions = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down',
  };

  document.addEventListener('keydown', (event) => {
    if (storeDialog?.open || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const action = keyActions[event.code];
    const buttonFocused = event.target.closest?.('button, a[href], [role="button"]');
    if (event.code === 'Space' && buttonFocused && state !== 'running') return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
      if (state === 'running' || state === 'paused') {
        event.preventDefault();
        if (!event.repeat) togglePause();
      }
    } else if (event.code === 'Enter' && !buttonFocused) {
      event.preventDefault();
      if (event.repeat) return;
      if (state === 'idle' || state === 'over') startRun();
      else if (state === 'paused') togglePause();
    } else if (action && state === 'running') {
      event.preventDefault();
      if (!event.repeat) direction(action, action === 'down');
    }
  });

  document.addEventListener('keyup', (event) => {
    if (keyActions[event.code] === 'down') braking = false;
  });

  window.addEventListener('blur', () => {
    if (state === 'running') togglePause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'running') togglePause();
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' || state !== 'running') return;
    touchStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (touchStart?.id !== event.pointerId) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = undefined;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) {
      direction('up');
    } else if (Math.abs(dx) > Math.abs(dy)) {
      direction(dx > 0 ? 'right' : 'left');
    } else {
      direction(dy < 0 ? 'up' : 'down');
    }
  });
  canvas.addEventListener('pointercancel', () => { touchStart = undefined; });

  playButton?.addEventListener('click', () => {
    if (state === 'paused') togglePause();
    else startRun();
    playButton.blur();
  });
  restartButton?.addEventListener('click', () => {
    startRun();
    restartButton.blur();
  });
  pauseButton?.addEventListener('click', () => {
    togglePause();
    pauseButton.blur();
  });
  audioButton?.addEventListener('click', () => {
    audioEnabled = !audioEnabled;
    writeStorage('audio', audioEnabled);
    syncMusicGain();
    audioButton.setAttribute('aria-pressed', String(audioEnabled));
    if (audioEnabled) playTone(440, .13, 'sine');
  });
  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => selectMode(button.dataset.mode));
  });
  document.querySelectorAll('[data-direction]').forEach((button) => {
    button.addEventListener('click', () => direction(button.dataset.direction));
  });
  document.querySelectorAll('[data-skin]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!Object.hasOwn(skins, button.dataset.skin)) return;
      skin = button.dataset.skin;
      writeStorage('skin', skin);
      syncSkin();
      needsRender = true;
    });
  });

  byId('store-button')?.addEventListener('click', () => {
    if (state === 'running') togglePause();
    if (storeDialog && !storeDialog.open) storeDialog.showModal();
  });
  byId('store-close')?.addEventListener('click', () => storeDialog?.close());

  courseSelect.addEventListener('change', () => {
    if (!Object.hasOwn(tracks, courseSelect.value)) return;
    if (state === 'running' || state === 'paused') return;
    pendingTrack = undefined;
    setTrack(courseSelect.value);
    resetRun();
    setState('idle');
  });
  profileForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (state === 'running' || state === 'paused') return;
    playerName = cleanName(playerNameInput.value);
    playerNameInput.value = playerName;
    writeStorage('player', playerName);
    statistics = loadStatistics();
    renderProfile();
    renderLeaderboard();
    if (pendingTrack) setTrack(pendingTrack);
    pendingTrack = undefined;
    resetRun();
    setState('idle');
  });
  audioButton?.setAttribute('aria-pressed', String(audioEnabled));

  canvas.style.touchAction = 'none';
  const observer = new ResizeObserver(layout);
  observer.observe(canvas);
  layout();
  resetRun();
  renderLeaderboard();
  syncMode();
  syncSkin();
  renderProfile();
  setState('idle');
  requestAnimationFrame(frame);
})();
