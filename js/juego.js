const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const hiScoreEl = document.getElementById('hi-score');
const livesEl = document.getElementById('lives');
const playerNameUi = document.getElementById('player-name-ui');
const messageEl = document.getElementById('message');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const resultPlayer = document.getElementById('result-player');
const resultName = document.getElementById('result-name');
const overlayText = document.getElementById('overlay-text');
const startBtn = document.getElementById('start-btn');
const characterOptions = document.getElementById('character-options');
const characterPreview = document.getElementById('character-preview');
const genderRow = document.getElementById('gender-row');
const genderButtons = genderRow.querySelectorAll('[data-gender]');
const container = document.getElementById('game-container');
const jumpBtn = document.getElementById('jump-btn');
const howToBtn = document.getElementById('how-to-btn');
const howToDialog = document.getElementById('how-to-dialog');
howToBtn.addEventListener('click', () => howToDialog.showModal());
const nameInput = document.getElementById('name-input');
nameInput.addEventListener('input', () => nameInput.setCustomValidity(''));

// ===== SONIDOS ESTILO MARIO BROS (Web Audio API) =====
let audioCtx = null;
function getAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// Sonido de salto (tipo Mario)
function playJump() {
  try {
    const ctx = getAudio();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.08);
    osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.2);
  } catch (e) {}
}

function playVictory() {
  try {
    const audio = getAudio();
    const now = audio.currentTime;
    const notes = [
      [587.33, 0.00, 0.07],
      [739.99, 0.08, 0.07],
      [987.77, 0.16, 0.13],
      [880.00, 0.32, 0.07],
      [1108.73, 0.40, 0.07],
      [1174.66, 0.52, 0.36]
    ];
    for (const [frequency, offset, duration] of notes) {
      const start = now + offset;
      const end = start + duration;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = 'square';
      tone.frequency.setValueAtTime(frequency, start);
      volume.gain.setValueAtTime(0.001, start);
      volume.gain.exponentialRampToValueAtTime(0.075, start + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.001, end);
      tone.connect(volume);
      volume.connect(audio.destination);
      tone.start(start);
      tone.stop(end);
    }
    playApplause(audio, now + 0.9);
  } catch {
    // La pantalla de victoria sigue disponible si el audio está bloqueado.
  }
}

function playApplause(audio, start) {
  const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.11), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const time = i / audio.sampleRate;
    const attack = Math.min(1, time / 0.0025);
    samples[i] = (Math.random() * 2 - 1) * attack * Math.exp(-time * 48);
  }

  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1350;
  filter.Q.value = 0.65;
  filter.connect(audio.destination);

  const clapCount = 28;
  let remaining = clapCount;
  for (let i = 0; i < clapCount; i++) {
    const clap = audio.createBufferSource();
    const volume = audio.createGain();
    clap.buffer = buffer;
    clap.playbackRate.value = 0.75 + Math.random() * 0.55;
    volume.gain.value = (0.21 + Math.random() * 0.17) * (1 - 0.7 * i / clapCount);
    clap.connect(volume);
    volume.connect(filter);
    clap.onended = () => {
      remaining--;
      if (remaining === 0) filter.disconnect();
    };
    clap.start(start + i * 0.067 + Math.random() * 0.05);
  }
}

function playCollect() {
  try {
    const audio = getAudio();
    const now = audio.currentTime;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = 'square';
    tone.frequency.setValueAtTime(740, now);
    tone.frequency.setValueAtTime(1175, now + 0.06);
    volume.gain.setValueAtTime(0.09, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    tone.connect(volume);
    volume.connect(audio.destination);
    tone.start(now);
    tone.stop(now + 0.18);
  } catch {
    // El juego continúa si el navegador no permite reproducir audio.
  }
}

// Sonido de perder vida / daño (tipo Mario)
function playHurt() {
  try {
    const ctx = getAudio();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.45);
  } catch (e) {}
}

// Sonido GAME OVER / "buuuu perdiste"
function playGameOver() {
  try {
    const ctx = getAudio();
    const now = ctx.currentTime;
    const notes = [
      [659.25, 0.00, 0.10],
      [698.46, 0.12, 0.08],
      [523.25, 0.22, 0.17],
      [415.30, 0.43, 0.11],
      [349.23, 0.56, 0.10],
      [261.63, 0.69, 0.33]
    ];
    for (const [frequency, offset, duration] of notes) {
      const start = now + offset;
      const end = start + duration;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, end);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(end);
    }
  } catch (e) {}
}

if (typeof ResizeObserver === 'function') {
  const resizeGame = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (width <= 0 || height <= 0) return;
    const worldWidth = Math.max(480, Math.round(canvas.height * width / height));
    if (canvas.width !== worldWidth) canvas.width = worldWidth;
  });
  resizeGame.observe(container);
}

const GOAL_SCORE = 1500;
const HIT_PENALTY = 150;
let gameState = 'start'; // start | playing | gameover | victory
let score = 0;
let bonusScore = 0;
let messageTimer;
let lives = 3;
let invincible = 0; // frames of invincibility after hit
let playerName = '';
let hiScore = 0;
try {
  hiScore = Math.max(0, Number.parseInt(localStorage.getItem('integridadHi'), 10) || 0);
} catch {
  // El récord de esta sesión sigue disponible si el navegador bloquea el almacenamiento.
}
hiScoreEl.textContent = formatScore(hiScore);
const BASE_SPEED = 2.4;
const BOOST_SCORE = 1000;
const BRIBE_SCORE = 1000;
const bribeOffer = { label: 'Soborno con dinero público', color: '#65354b' };
const BOOST_SPEED = 2.52;
let speed = BASE_SPEED;
let trackDistance = 0;
let frame = 0;
const JUMP_GRAVITY = 0.28;
const JUMP_VELOCITY = -10.2;
let gender = 'mujer';

const player = {
  x: 80,
  y: 220,
  width: 48,
  height: 56,
  dy: 0,
  grounded: true
};

let obstacles = [];
let collectibles = [];
let particles = [];
let lastSpawn = null;
let bribeSpawned = false;
let spawnCount = 0;
let nextSpawnFrame = 80;

const obstacleTypes = [
  { emoji: '💵', label: 'Cohecho', color: '#2a9d8f' },
  { emoji: '💰', label: 'Peculado', color: '#e9c46a' },
  { emoji: '📦', label: 'Desvío de Recursos Públicos', color: '#e76f51' },
  { emoji: '🤝', label: 'Tráfico de influencias', color: '#f4a261' },
  { emoji: '💎', label: 'Enriquecimiento oculto', color: '#6c757d' },
  { emoji: '⚖️', label: 'Abuso de funciones', color: '#d62828' },
  { emoji: '⛔', label: 'Obstrucción de la justicia', color: '#b03a48' },
  { emoji: '🕸️', label: 'Redes de corrupción', color: '#6c757d' },
  { emoji: '⚠️', label: 'Conflictos de interés', color: '#e9c46a' },
  { emoji: '🔐', label: 'Filtración de datos privilegiados', color: '#2a9d8f' },
  { emoji: '📋', label: 'Favoritismo en contratos', color: '#f4a261' },
  { emoji: '🎭', label: 'Simulación administrativa', color: '#806085' },
  { emoji: '🔁', label: 'Conducta normalizada', color: '#6c757d' },
  { emoji: '🤝', label: 'Compadrazgos o palancas', color: '#e76f51' },
  { emoji: '🚗', label: 'Uso personal de bienes públicos', color: '#2a9d8f' },
  { emoji: '⏱️', label: 'Ausentismo y abandono del puesto', color: '#e9c46a' },
  { emoji: '🤐', label: 'Omisión de denuncia', color: '#806085' },
  { emoji: '📝', label: 'Justificantes falsos', color: '#f4a261' },
  { emoji: '📄', label: 'Omitir declaración de bienes e intereses', color: '#d62828' }
];

const PRINCIPLE_POINTS = 75;
const collectTypes = [
  'Legalidad',
  'Honradez',
  'Lealtad',
  'Imparcialidad',
  'Eficiencia',
  'Economía',
  'Disciplina',
  'Profesionalismo',
  'Objetividad',
  'Cooperación',
  'Igualdad',
  'No discriminación',
  'Respeto',
  'Liderazgo',
  'Equidad de género',
  'Respeto a los derechos humanos'
].map(label => ({ emoji: '⭐', label, points: PRINCIPLE_POINTS }));

function drawCharacterPortrait(portrait) {
  const portraitContext = portrait.getContext('2d');
  const scale = portrait.width / 60;
  portraitContext.clearRect(0, 0, portrait.width, portrait.height);
  portraitContext.save();
  portraitContext.scale(scale, scale);
  drawPlayer(portraitContext, 6, 24, true);
  portraitContext.restore();
}

const characterCategories = [...characterOptions.querySelectorAll('.character-categories button')];
for (const button of characterCategories) {
  button.addEventListener('click', () => {
    for (const category of characterCategories) {
      const active = category === button;
      category.setAttribute('aria-pressed', String(active));
      document.getElementById(category.getAttribute('aria-controls')).hidden = !active;
    }
  });
}

function updateCharacterPreview() {
  drawCharacterPortrait(characterPreview);
  for (const input of characterOptions.querySelectorAll('[name="hair"]')) {
    const thumbnail = input.nextElementSibling.querySelector('canvas');
    const context = thumbnail.getContext('2d');
    context.clearRect(0, 0, thumbnail.width, thumbnail.height);
    context.save();
    const scale = thumbnail.width / 60;
    context.scale(scale, scale);
    drawPlayer(context, 6, 24, true, input.value);
    context.restore();
  }
}
characterOptions.addEventListener('change', updateCharacterPreview);

for (const button of genderButtons) {
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    gender = button.dataset.gender;
    for (const option of genderButtons) {
      const selected = option === button;
      option.classList.toggle('selected', selected);
      option.setAttribute('aria-pressed', selected);
    }
    updateCharacterPreview();
  });
}

function updateLivesDisplay() {
  livesEl.textContent = '❤️ '.repeat(lives).trim() || '💀';
}

function showMessage(text, duration = 2000, isPrinciple = false) {
  messageEl.textContent = text;
  messageEl.classList.toggle('principle', isPrinciple);
  messageEl.classList.add('show');
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => messageEl.classList.remove('show'), duration);
}

function startGame() {
  const name = nameInput.value.trim().normalize('NFC').replace(/\s+/g, ' ');
  const nameFormat = /^\p{L}[\p{L}\p{M}]*(?:[ .'’\-]\p{L}[\p{L}\p{M}]*)*\.?$/u;
  if (!nameFormat.test(name)) {
    nameInput.setCustomValidity(name
      ? 'Escribe tu nombre real con letras, sin números ni otros símbolos.'
      : 'Escribe tu nombre real para comenzar.');
    nameInput.reportValidity();
    return;
  }

  // Activar audio con el gesto del usuario
  try { getAudio(); } catch (e) {}

  playerName = name;
  playerNameUi.textContent = playerName;

  gameState = 'playing';
  overlay.classList.add('hidden');
  container.classList.remove('menu');
  jumpBtn.hidden = false;
  jumpBtn.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  clearTimeout(messageTimer);
  messageEl.classList.remove('show');
  score = 0;
  bonusScore = 0;
  lives = 3;
  invincible = 0;
  frame = 0;
  speed = BASE_SPEED;
  trackDistance = 0;
  obstacles = [];
  collectibles = [];
  particles = [];
  lastSpawn = null;
  bribeSpawned = false;
  spawnCount = 0;
  nextSpawnFrame = 80;
  player.y = 220;
  player.dy = 0;
  player.grounded = true;
  scoreEl.textContent = formatScore(0);
  updateLivesDisplay();
}

function finishGame(won) {
  gameState = won ? 'victory' : 'gameover';
  if (won) playVictory();
  else playGameOver();
  if (score > hiScore) {
    hiScore = score;
    hiScoreEl.textContent = formatScore(hiScore);
    try {
      localStorage.setItem('integridadHi', String(hiScore));
    } catch {
      // El récord permanece visible en esta sesión.
    }
  }
  overlayTitle.textContent = won ? 'ERES UNA PERSONA LIBRE DE CORRUPCIÓN' : 'Se acabaron tus vidas';
  overlayTitle.classList.remove('start-title');
  overlay.classList.toggle('victory', won);
  overlay.classList.toggle('defeat', !won);
  resultName.textContent = playerName;
  resultName.hidden = false;
  overlayText.textContent = 'Puntuación final: ' + score;
  startBtn.textContent = 'Jugar de nuevo';
  howToBtn.hidden = true;
  drawCharacterPortrait(resultPlayer);
  characterOptions.hidden = true;
  const characterLabel = gender === 'sin-declarar' ? 'Personaje elegido' : 'Personaje elegido: ' + gender;
  resultPlayer.setAttribute('aria-label', characterLabel);
  resultPlayer.hidden = false;
  genderRow.hidden = true;
  nameInput.parentElement.hidden = true;
  jumpBtn.hidden = true;
  container.classList.add('menu');
  overlay.classList.remove('hidden');
  startBtn.focus({ preventScroll: true });
}

function spawnTrackItem() {
  if (!bribeSpawned && score >= BRIBE_SCORE) {
    // Mantener espacio para saltar si ya hay otro elemento cerca del borde.
    const x = Math.max(canvas.width - 18, lastSpawn ? lastSpawn.x + 320 : 0);
    lastSpawn = spawnObstacle(x, bribeOffer, 64, 54);
    bribeSpawned = true;
    return;
  }

  const spawnX = canvas.width + 30;
  if (frame < nextSpawnFrame || (lastSpawn && spawnX - lastSpawn.x < 320)) return;

  spawnCount++;
  lastSpawn = spawnCount % 3 === 0 ? spawnCollectible(spawnX) : spawnObstacle(spawnX);
  nextSpawnFrame = frame + Math.max(52, 68 - Math.floor(score / 100));
}

function spawnObstacle(
  x,
  type = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)],
  height = 40 + Math.random() * 26,
  width = 42
) {
  const obstacle = {
    x,
    y: 270 - height,
    width,
    height,
    type,
    passed: false,
    hit: false
  };
  obstacles.push(obstacle);
  return obstacle;
}

function spawnCollectible(x) {
  const type = collectTypes[Math.floor(Math.random() * collectTypes.length)];
  const collectible = {
    x,
    y: 110 + Math.random() * 90,
    width: 30,
    height: 30,
    type: type,
    bob: Math.random() * Math.PI * 2
  };
  collectibles.push(collectible);
  return collectible;
}

function createParticles(x, y, color) {
  for (let i = 0; i < 10; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 28 + Math.random() * 18,
      color
    });
  }
}

// ===== DIBUJO DEL PERSONAJE =====
function fillRoundedRect(ctx, x, y, width, height, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function drawPlayer(ctx, x = player.x, y = player.y, preview = false, selectedHair = overlay.elements.hair.value) {
  const skinColor = overlay.elements.skin.value;
  const legSwing = !preview && player.grounded ? Math.sin(frame * 0.35) * 5 : 0;

  // parpadeo cuando es invencible
  if (!preview && invincible > 0 && Math.floor(invincible / 4) % 2 === 0) return;

  // Sombra
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(x + 24, preview ? y + 58 : 278, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Piernas (mezclilla)
  for (const [offset, swing] of [[12, legSwing], [26, -legSwing]]) {
    fillRoundedRect(ctx, x + offset, y + 38, 10, 18 + swing, 2, '#31496a');
    ctx.fillStyle = '#627f9c';
    ctx.fillRect(x + offset + 1.5, y + 42, 2, 11 + swing);
    const shoeY = y + 54 + swing * 0.3;
    fillRoundedRect(ctx, x + offset - 2, shoeY, 14, 5, 2, '#202734');
    fillRoundedRect(ctx, x + offset - 2, shoeY + 4, 14, 1.5, 0.75, '#9ba5af');
  }

  // Cuerpo (camisa blanca)
  fillRoundedRect(ctx, x + 10, y + 16, 28, 26, 4, '#f1e9e2');
  ctx.fillStyle = '#cfc5bd';
  ctx.fillRect(x + 23.5, y + 20, 1, 21);

  // Chaleco rojo vino
  fillRoundedRect(ctx, x + 10, y + 16, 10, 24, 3, '#6b2d3c');
  fillRoundedRect(ctx, x + 28, y + 16, 10, 24, 3, '#6b2d3c');
  ctx.fillStyle = '#9c545f';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 17);
  ctx.lineTo(x + 21, y + 19);
  ctx.lineTo(x + 18, y + 27);
  ctx.closePath();
  ctx.moveTo(x + 34, y + 17);
  ctx.lineTo(x + 27, y + 19);
  ctx.lineTo(x + 30, y + 27);
  ctx.closePath();
  ctx.fill();
  fillRoundedRect(ctx, x + 30, y + 29, 5, 2.5, 0.75, '#422332');
  ctx.fillStyle = '#f4a261';
  ctx.beginPath();
  ctx.arc(x + 24, y + 26, 2, 0, Math.PI * 2);
  ctx.arc(x + 24, y + 34, 2, 0, Math.PI * 2);
  ctx.fill();

  // Cabeza
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.ellipse(x + 24, y + 7, 12.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(90, 37, 29, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x + 15.5, y + 11, 2.5, 1.2, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 32.5, y + 11, 2.5, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cabello
  const length = selectedHair === 'default'
    ? (gender === 'mujer' ? 'medium' : 'short')
    : selectedHair;

  const hairColor = overlay.elements.hairColor.value;

  if (length !== 'short') {
    const sideLength = length === 'long' ? 32 : 16;
    ctx.fillStyle = hairColor === 'default' ? '#4a3728' : hairColor;
    ctx.beginPath();
    ctx.arc(x + 24, y + 4, 14, Math.PI, 0);
    ctx.fill();
    const color = ctx.fillStyle;
    fillRoundedRect(ctx, x + 8, y + 3, 7, sideLength + 1, 3, color);
    fillRoundedRect(ctx, x + 33, y + 3, 7, sideLength + 1, 3, color);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x + 10, y + 6, 1, sideLength - 5);
    ctx.fillRect(x + 36, y + 6, 1, sideLength - 5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + 24, y - 1, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = hairColor === 'default' ? '#2c2118' : hairColor;
    ctx.beginPath();
    ctx.arc(x + 24, y + 1, 12.5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 24, y + 2, 12, 7, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + 11.5, y + 3, 5, 9);
    ctx.fillRect(x + 31.5, y + 3, 5, 9);
  }

  const hat = overlay.elements.hat.value;
  if (hat === 'christmas') {
    // Gorro navideño
    ctx.fillStyle = '#c52136';
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.quadraticCurveTo(x + 12, y - 19, x + 26, y - 20);
    ctx.quadraticCurveTo(x + 37, y - 21, x + 43, y - 9);
    ctx.lineTo(x + 35, y - 13);
    ctx.lineTo(x + 37, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ee5867';
    ctx.beginPath();
    ctx.moveTo(x + 13, y - 3);
    ctx.quadraticCurveTo(x + 20, y - 24, x + 34, y - 17);
    ctx.quadraticCurveTo(x + 22, y - 18, x + 19, y - 3);
    ctx.fill();
    ctx.fillStyle = '#fff7ef';
    ctx.beginPath();
    ctx.roundRect(x + 9, y - 4, 30, 7, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 43, y - 8, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'wine-cap') {
    fillRoundedRect(ctx, x + 10, y - 13, 27, 14, [10, 10, 2, 2], '#782843');
    ctx.strokeStyle = '#b4627c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 23, y - 12);
    ctx.quadraticCurveTo(x + 18, y - 8, x + 18, y - 2);
    ctx.stroke();

    ctx.fillStyle = '#4e142b';
    ctx.beginPath();
    ctx.moveTo(x + 17, y - 2);
    ctx.quadraticCurveTo(x + 32, y - 4, x + 44, y - 1);
    ctx.quadraticCurveTo(x + 47, y + 2, x + 40, y + 3);
    ctx.lineTo(x + 18, y + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Ojos
  ctx.fillStyle = '#1b263b';
  ctx.beginPath();
  ctx.arc(x + 19, y + 7, 2.2, 0, Math.PI * 2);
  ctx.arc(x + 29, y + 7, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + 19.7, y + 6.3, 0.8, 0, Math.PI * 2);
  ctx.arc(x + 29.7, y + 6.3, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Sonrisa
  ctx.strokeStyle = '#8b5e3c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + 24, y + 11, 4, 0.15, Math.PI - 0.15);
  ctx.stroke();

  const glasses = overlay.elements.glasses.value;
  if (glasses !== 'none') {
    ctx.strokeStyle = '#192332';
    ctx.lineWidth = 1.4;
    for (const center of [18.5, 29.5]) {
      ctx.beginPath();
      if (glasses === 'round') {
        ctx.arc(x + center, y + 7, 4.5, 0, Math.PI * 2);
      } else {
        ctx.roundRect(x + center - 4.5, y + 3, 9, 8, 1.3);
      }
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x + 23, y + 6.5);
    ctx.lineTo(x + 25, y + 6.5);
    ctx.stroke();
  }

  // Brazos
  for (const offset of [4, 36]) {
    fillRoundedRect(ctx, x + offset, y + 24, 8, 12, 3, skinColor);
    fillRoundedRect(ctx, x + offset, y + 19, 8, 9, 2, '#fffaf4');
    ctx.fillStyle = '#d5cbc6';
    ctx.fillRect(x + offset + 1, y + 26, 6, 1);
  }

  if (overlay.elements.badge.value === 'on') {
    ctx.strokeStyle = '#243657';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 17);
    ctx.lineTo(x + 24, y + 29);
    ctx.lineTo(x + 30, y + 17);
    ctx.stroke();

    ctx.fillStyle = '#243657';
    ctx.fillRect(x + 18, y + 27, 12, 12);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 19, y + 28, 10, 10);
    ctx.fillStyle = '#05796d';
    ctx.fillRect(x + 19, y + 28, 10, 3);
    ctx.fillStyle = skinColor;
    ctx.fillRect(x + 20, y + 32, 3, 4);
    ctx.fillStyle = '#243657';
    ctx.fillRect(x + 24, y + 33, 4, 1);
    ctx.fillRect(x + 24, y + 35, 3, 1);
  }
}

function drawGround() {
  ctx.fillStyle = '#b96332';
  ctx.fillRect(0, 270, canvas.width, canvas.height - 270);
  ctx.fillStyle = '#29b638';
  ctx.fillRect(0, 270, canvas.width, 10);
  ctx.fillStyle = '#a0ef43';
  ctx.fillRect(0, 270, canvas.width, 3);
  const offset = (trackDistance * 0.45) % 40;
  for (let x = -offset; x < canvas.width; x += 40) {
    ctx.fillStyle = '#e78e48';
    ctx.fillRect(x + 7, 284, 13, 4);
    ctx.fillStyle = '#914728';
    ctx.fillRect(x + 24, 293, 9, 3);
    ctx.fillRect(x + 5, 315, 12, 4);
    ctx.fillStyle = '#e78e48';
    ctx.fillRect(x + 22, 305, 11, 4);
  }
}

function drawBribeOffer({ x, y }) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // La mano y el fajo quedan hacia el lado por donde llega el corredor.
  ctx.fillStyle = '#272334';
  ctx.fillRect(24, 45, 10, 15);
  ctx.fillRect(39, 45, 10, 15);
  ctx.fillRect(21, 59, 14, 5);
  ctx.fillRect(37, 59, 14, 5);
  ctx.fillStyle = bribeOffer.color;
  ctx.fillRect(22, 24, 29, 23);
  ctx.fillRect(12, 28, 14, 8);
  ctx.fillStyle = '#c58967';
  ctx.fillRect(8, 28, 9, 8);
  ctx.fillRect(27, 8, 19, 18);
  ctx.fillStyle = '#24212a';
  ctx.fillRect(26, 2, 21, 8);
  ctx.fillRect(24, 7, 25, 4);
  ctx.fillRect(27, 13, 17, 5);
  ctx.fillStyle = '#fff0c5';
  ctx.fillRect(34, 27, 5, 15);

  ctx.fillStyle = '#164635';
  ctx.fillRect(0, 20, 23, 13);
  ctx.fillStyle = '#79c69c';
  ctx.fillRect(2, 18, 21, 10);
  ctx.fillStyle = '#f5d67c';
  ctx.fillRect(9, 18, 6, 13);
  ctx.restore();
}

function drawObstacle(obs) {
  if (obs.type === bribeOffer) {
    drawBribeOffer(obs);
  } else {
    // Cuerpo del obstáculo
    ctx.fillStyle = obs.type.color;
    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(obs.x, obs.y, obs.width, 4);
    ctx.strokeStyle = '#542438';
    ctx.lineWidth = 2;
    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

    // Emoji más grande
    ctx.font = '24px serif';
    ctx.textAlign = 'center';
    ctx.fillText(obs.type.emoji, obs.x + obs.width / 2, obs.y + 26);
  }

  if (obs.x >= canvas.width || obs.x + obs.width <= player.x) return;

  // Las etiquetas largas se dividen por palabras y se mantienen dentro del lienzo.
  ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
  if (!obs.type.labelLines) {
    const lines = [];
    let line = '';
    for (const word of obs.type.label.split(' ')) {
      const candidate = line ? line + ' ' + word : word;
      if (line && ctx.measureText(candidate).width > 244) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
    obs.type.labelLines = lines;
    obs.type.labelWidth = Math.max(...lines.map(text => ctx.measureText(text).width));
  }
  const lines = obs.type.labelLines;
  const lineHeight = 22;
  const inset = obs.type.labelWidth / 2 + 5;
  const labelX = Math.max(inset, Math.min(obs.x + obs.width / 2, canvas.width - inset));
  const labelY = obs.y - lines.length * lineHeight - 5;
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, index) => {
    ctx.fillText(line, labelX, labelY + lineHeight * (index + 0.5));
  });
  ctx.textBaseline = 'alphabetic';
}

function drawCollectible(c) {
  const bobY = Math.sin(frame * 0.12 + c.bob) * 5;
  const x = c.x + c.width / 2;
  const y = c.y + c.height / 2 + bobY;
  ctx.fillStyle = 'rgba(255, 224, 55, 0.36)';
  ctx.beginPath();
  ctx.arc(x, y, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '28px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(c.type.emoji, x, y);

  if (x >= 0 && x <= canvas.width) {
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    const width = (c.type.labelWidth ??= ctx.measureText(c.type.label).width) + 22;
    const height = 32;
    const left = Math.max(5, Math.min(x - width / 2, canvas.width - width - 5));
    const top = y - height - 21;
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, 8);
    ctx.fillStyle = '#6b2337';
    ctx.fill();
    ctx.strokeStyle = '#f2cd70';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(c.type.label, left + width / 2, top + height / 2);
  }
  ctx.textBaseline = 'alphabetic';
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / 35);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
    ctx.globalAlpha = 1;
  });
}

function drawClouds() {
  ctx.fillStyle = '#ffffff';
  const cloudX = (frame * 0.25) % (canvas.width + 220);
  ctx.beginPath();
  ctx.arc(cloudX - 120, 48, 22, 0, Math.PI * 2);
  ctx.arc(cloudX - 90, 42, 28, 0, Math.PI * 2);
  ctx.arc(cloudX - 55, 52, 20, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills() {
  const scale = canvas.width / 800;
  ctx.fillStyle = '#87dd6a';
  ctx.beginPath();
  ctx.moveTo(0, 270);
  ctx.quadraticCurveTo(103 * scale, 149, 232 * scale, 270);
  ctx.quadraticCurveTo(374 * scale, 123, 518 * scale, 270);
  ctx.quadraticCurveTo(666 * scale, 151, canvas.width, 260);
  ctx.lineTo(canvas.width, 270);
  ctx.closePath();
  ctx.fill();
}

// Barra de progreso hacia la meta
function drawProgress() {
  const pct = Math.min(1, score / GOAL_SCORE);
  const barW = Math.min(160, canvas.width * 0.25);
  const barH = 8;
  const barX = (canvas.width - barW) / 2;
  const barY = canvas.height - 15;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = '#2d6a4f';
  ctx.fillRect(barX, barY, barW * pct, barH);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.strokeRect(barX, barY, barW, barH);
}

function update() {
  if (gameState !== 'playing') return;

  frame++;
  if (invincible > 0) invincible--;

  const distanceScore = Math.floor(frame / 5);
  if (distanceScore + bonusScore >= GOAL_SCORE) {
    updateScore(distanceScore);
    return;
  }

  player.dy += JUMP_GRAVITY;
  player.y += player.dy;
  if (player.y >= 220) {
    player.y = 220;
    player.dy = 0;
    player.grounded = true;
  }

  trackDistance += speed;
  spawnTrackItem();

  // Obstáculos
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.x -= speed;

    if (
      !obs.hit && invincible <= 0 &&
      player.x < obs.x + obs.width - 10 &&
      player.x + player.width - 10 > obs.x &&
      player.y < obs.y + obs.height &&
      player.y + player.height > obs.y + 6
    ) {
      createParticles(player.x + 24, player.y + 24, '#e76f51');
      obs.hit = true;
      lives--;
      const pointsLost = Math.min(HIT_PENALTY, distanceScore + bonusScore);
      bonusScore -= pointsLost;
      updateLivesDisplay();
      invincible = 90; // ~1.5 segundos de invencibilidad
      if (lives > 0) playHurt();
      const pointLossMessage = pointsLost > 0 ? ' · −' + pointsLost + ' puntos' : '';
      showMessage('¡Cuidado! ' + obs.type.label + ' (−1 vida' + pointLossMessage + ')');

      if (lives <= 0) {
        score = distanceScore + bonusScore;
        scoreEl.textContent = formatScore(score);
        finishGame(false);
        return;
      }
    }

    if (!obs.passed && obs.x + obs.width < player.x) {
      obs.passed = true;
      if (!obs.hit) {
        bonusScore += 10;
        if (obs.type === bribeOffer) showMessage('¡Rechazaste el soborno! +10 puntos');
      }
    }
    if (obs.x + obs.width < 0) obstacles.splice(i, 1);
  }

  // Coleccionables
  for (let i = collectibles.length - 1; i >= 0; i--) {
    const c = collectibles[i];
    c.x -= speed;
    if (
      player.x < c.x + c.width &&
      player.x + player.width > c.x &&
      player.y < c.y + c.height + 12 &&
      player.y + player.height > c.y
    ) {
      bonusScore += c.type.points;
      playCollect();
      createParticles(c.x + 15, c.y + 15, '#40916c');
      showMessage('+' + c.type.points + ' · ' + c.type.label, 2600, true);
      collectibles.splice(i, 1);
      continue;
    }
    if (c.x + c.width < 0) collectibles.splice(i, 1);
  }

  if (updateScore(distanceScore)) return;

  // Partículas
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function formatScore(points) {
  return String(points).padStart(4, '0');
}

function updateScore(distanceScore) {
  const total = Math.min(GOAL_SCORE, distanceScore + bonusScore);
  if (score !== total) {
    score = total;
    scoreEl.textContent = formatScore(score);
  }
  if (score >= BOOST_SCORE) speed = BOOST_SPEED;
  if (score < GOAL_SCORE) return false;
  finishGame(true);
  return true;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const grad = ctx.createLinearGradient(0, 0, 0, 270);
  grad.addColorStop(0, '#35a8fa');
  grad.addColorStop(0.55, '#8bdcff');
  grad.addColorStop(1, '#e0faff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, 270);

  drawClouds();
  drawHills();
  drawGround();
  drawPlayer(ctx);
  obstacles.forEach(drawObstacle);
  collectibles.forEach(drawCollectible);
  drawParticles();
  if (gameState === 'playing') drawProgress();
}

const STEP_MS = 1000 / 60;
let lastTime = null;
let accumulator = 0;

function loop(now) {
  if (gameState === 'playing' && !document.hidden) {
    accumulator += Math.min(now - (lastTime ?? now), 100);
    while (gameState === 'playing' && accumulator + 0.00001 >= STEP_MS) {
      update();
      accumulator -= STEP_MS;
    }
    draw();
  } else {
    accumulator = 0;
  }
  lastTime = now;
  requestAnimationFrame(loop);
}

function jump() {
  if (gameState !== 'playing' || !player.grounded) return;
  player.dy = JUMP_VELOCITY;
  player.grounded = false;
  playJump();
}

document.addEventListener('visibilitychange', () => {
  lastTime = null;
  accumulator = 0;
});
document.addEventListener('keydown', (event) => {
  if (gameState !== 'playing' || !['Space', 'ArrowUp'].includes(event.code)) return;
  event.preventDefault();
  if (!event.repeat) jump();
});
function jumpOnPointerDown(event) {
  if (event.isPrimary && event.button === 0) jump();
}

canvas.addEventListener('pointerdown', jumpOnPointerDown);
jumpBtn.addEventListener('pointerdown', jumpOnPointerDown);
jumpBtn.addEventListener('click', (event) => {
  // La activación por teclado o tecnología de asistencia no genera pointerdown.
  if (event.detail === 0) jump();
});
overlay.addEventListener('submit', (event) => {
  event.preventDefault();
  if (gameState !== 'playing') startGame();
});
updateCharacterPreview();
requestAnimationFrame(loop);
