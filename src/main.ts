import './style.css';
import { SynthAudio } from './audio';
import { GameEngine, type HudSnapshot } from './game';
import { LEVELS } from './levels';
import { getLevelStats, loadMuted, saveMuted } from './storage';
import type { LevelData } from './types';

// DOM Elements
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hud = document.getElementById('hud') as HTMLElement;
const hudMode = document.getElementById('hud-mode') as HTMLElement;
const hudPracticeBadge = document.getElementById('hud-practice-badge') as HTMLElement;
const hudProgressFill = document.getElementById('hud-progress-fill') as HTMLElement;
const hudPercent = document.getElementById('hud-percent') as HTMLElement;
const hudAttempt = document.getElementById('hud-attempt') as HTMLElement;

const btnCheckpoint = document.getElementById('btn-checkpoint') as HTMLButtonElement;
const btnPracticeHud = document.getElementById('btn-practice-hud') as HTMLButtonElement;
const btnMuteHud = document.getElementById('btn-mute-hud') as HTMLButtonElement;
const btnRestartHud = document.getElementById('btn-restart-hud') as HTMLButtonElement;
const btnPauseHud = document.getElementById('btn-pause-hud') as HTMLButtonElement;

const menuOverlay = document.getElementById('menu-overlay') as HTMLElement;
const levelGrid = document.getElementById('level-grid') as HTMLElement;
const chkPracticeMenu = document.getElementById('chk-practice-menu') as HTMLInputElement;
const btnMuteMenu = document.getElementById('btn-mute-menu') as HTMLButtonElement;

const pauseModal = document.getElementById('pause-modal') as HTMLElement;
const pauseSubtitle = document.getElementById('pause-subtitle') as HTMLElement;
const btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
const btnRestartModal = document.getElementById('btn-restart-modal') as HTMLButtonElement;
const btnMenuPause = document.getElementById('btn-menu-pause') as HTMLButtonElement;

const winModal = document.getElementById('win-modal') as HTMLElement;
const winStats = document.getElementById('win-stats') as HTMLElement;
const btnReplayWin = document.getElementById('btn-replay-win') as HTMLButtonElement;
const btnMenuWin = document.getElementById('btn-menu-win') as HTMLButtonElement;

// Audio & Engine setup
const audio = new SynthAudio(loadMuted());
let activeLevel: LevelData = LEVELS[0];
let inGame = false;

const engine = new GameEngine(canvas, audio, {
  onHudUpdate: updateHud,
  onLevelComplete: (level, attempts, practiceMode) => {
    winStats.textContent = practiceMode
      ? `${level.name} cleared in Practice Mode (${attempts} attempts)`
      : `${level.name} cleared in ${attempts} attempt${attempts === 1 ? '' : 's'}!`;
    winModal.classList.remove('hidden');
  },
  onPauseChange: (paused) => {
    pauseSubtitle.textContent = activeLevel.name;
    pauseModal.classList.toggle('hidden', !paused);
  },
});

function updateHud(snap: HudSnapshot): void {
  hudMode.textContent = `${snap.mode.toUpperCase()} • ${snap.speedMult}x`;
  hudProgressFill.style.width = `${snap.percent}%`;
  hudProgressFill.style.background = activeLevel.theme.accent;
  hudPercent.textContent = `${snap.percent}%`;
  hudAttempt.textContent = `ATTEMPT ${snap.attempt}`;

  hudPracticeBadge.classList.toggle('hidden', !snap.practiceMode);
  btnCheckpoint.classList.toggle('hidden', !snap.practiceMode);
  btnPracticeHud.classList.toggle('active', snap.practiceMode);
  btnCheckpoint.textContent = `+ CP (${snap.checkpointsCount})`;
}

function syncMuteUI(): void {
  const label = audio.isMuted() ? 'Sound: Off' : 'Sound: On';
  btnMuteHud.textContent = label;
  btnMuteMenu.textContent = label;
}

function toggleMute(): void {
  audio.init();
  const next = !audio.isMuted();
  audio.setMuted(next);
  saveMuted(next);
  syncMuteUI();
}

function renderLevelCards(): void {
  levelGrid.innerHTML = '';
  for (const level of LEVELS) {
    const stats = getLevelStats(level.id);
    const card = document.createElement('div');
    card.className = 'level-card';

    const badgeClass = level.difficulty === 'Normal' ? 'badge-normal' : 'badge-hard';
    card.innerHTML = `
      <div class="level-card-top">
        <div>
          <div class="level-name">${level.name}</div>
          <div class="level-sub">${level.subtitle}</div>
        </div>
        <span class="badge ${badgeClass}">${level.difficulty}</span>
      </div>
      <div class="level-best">
        <div class="level-best-row">
          <span>${stats.completed ? 'COMPLETED' : 'BEST PROGRESS'}</span>
          <span>${stats.bestPercent}%</span>
        </div>
        <div class="best-track">
          <div class="best-fill" style="width: ${stats.bestPercent}%; background: ${level.theme.accent};"></div>
        </div>
      </div>
      <button class="btn-primary" style="background: ${level.theme.accent};" data-level-id="${level.id}">
        Play ${level.name}
      </button>
    `;

    const playBtn = card.querySelector('button') as HTMLButtonElement;
    playBtn.addEventListener('click', () => startLevel(level));
    levelGrid.appendChild(card);
  }
}

function startLevel(level: LevelData): void {
  activeLevel = level;
  inGame = true;
  menuOverlay.classList.add('hidden');
  pauseModal.classList.add('hidden');
  winModal.classList.add('hidden');
  hud.classList.remove('hidden');
  engine.startLevel(level, chkPracticeMenu.checked);
}

function returnToMenu(): void {
  inGame = false;
  engine.stop();
  hud.classList.add('hidden');
  pauseModal.classList.add('hidden');
  winModal.classList.add('hidden');
  renderLevelCards();
  menuOverlay.classList.remove('hidden');
}

// Button listeners
btnMuteMenu.addEventListener('click', toggleMute);
btnMuteHud.addEventListener('click', toggleMute);
btnRestartHud.addEventListener('click', () => engine.restartFromStart());
btnPauseHud.addEventListener('click', () => engine.togglePause());
btnPracticeHud.addEventListener('click', () => {
  const isPrac = engine.togglePracticeMode();
  chkPracticeMenu.checked = isPrac;
});
btnCheckpoint.addEventListener('click', () => engine.placeManualCheckpoint());

btnResume.addEventListener('click', () => engine.setPaused(false));
btnRestartModal.addEventListener('click', () => engine.restartFromStart());
btnMenuPause.addEventListener('click', returnToMenu);

btnReplayWin.addEventListener('click', () => startLevel(activeLevel));
btnMenuWin.addEventListener('click', returnToMenu);

// Keyboard controls
const JUMP_KEYS = new Set(['Space', 'KeyW', 'ArrowUp']);

window.addEventListener('keydown', (e) => {
  if (JUMP_KEYS.has(e.code)) {
    if (inGame) {
      e.preventDefault();
      engine.handlePressDown();
    }
    return;
  }

  if (e.repeat) return;

  if (e.code === 'KeyM') {
    toggleMute();
  } else if (e.code === 'Escape' && inGame) {
    engine.togglePause();
  } else if (e.code === 'KeyR' && inGame) {
    winModal.classList.add('hidden');
    engine.restartFromStart();
  } else if (e.code === 'KeyP' && inGame) {
    const isPrac = engine.togglePracticeMode();
    chkPracticeMenu.checked = isPrac;
  } else if (e.code === 'KeyC' && inGame) {
    engine.placeManualCheckpoint();
  }
});

window.addEventListener('keyup', (e) => {
  if (JUMP_KEYS.has(e.code)) {
    engine.handlePressUp();
  }
});

// Pointer / Touch controls on canvas
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0 && inGame) {
    engine.handlePressDown();
  }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    engine.handlePressUp();
  }
});

canvas.addEventListener(
  'touchstart',
  (e) => {
    if (inGame) {
      e.preventDefault();
      engine.handlePressDown();
    }
  },
  { passive: false }
);
window.addEventListener('touchend', () => {
  engine.handlePressUp();
});
window.addEventListener('touchcancel', () => {
  engine.handlePressUp();
});

window.addEventListener('resize', () => engine.resize());

// Initialize UI
syncMuteUI();
renderLevelCards();
