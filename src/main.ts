import './style.css';
import { SynthAudio } from './audio';
import { GameEngine, type HudSnapshot } from './game';
import { LEVELS } from './levels';
import { getLevelStats, loadMuted, saveMuted } from './storage';
import type { LevelData } from './types';

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required DOM element #${id}`);
  }
  return el as T;
}

const canvas = getEl<HTMLCanvasElement>('game-canvas');
const hud = getEl<HTMLElement>('hud');
const hudMode = getEl<HTMLElement>('hud-mode');
const hudPracticeBadge = getEl<HTMLElement>('hud-practice-badge');
const hudProgressFill = getEl<HTMLElement>('hud-progress-fill');
const hudPercent = getEl<HTMLElement>('hud-percent');
const hudAttempt = getEl<HTMLElement>('hud-attempt');

const btnCheckpoint = getEl<HTMLButtonElement>('btn-checkpoint');
const btnDelCheckpoint = getEl<HTMLButtonElement>('btn-del-checkpoint');
const btnPracticeHud = getEl<HTMLButtonElement>('btn-practice-hud');
const btnMuteHud = getEl<HTMLButtonElement>('btn-mute-hud');
const btnRestartHud = getEl<HTMLButtonElement>('btn-restart-hud');
const btnPauseHud = getEl<HTMLButtonElement>('btn-pause-hud');

const menuOverlay = getEl<HTMLElement>('menu-overlay');
const levelGrid = getEl<HTMLElement>('level-grid');
const chkPracticeMenu = getEl<HTMLInputElement>('chk-practice-menu');
const btnMuteMenu = getEl<HTMLButtonElement>('btn-mute-menu');

const pauseModal = getEl<HTMLElement>('pause-modal');
const pauseSubtitle = getEl<HTMLElement>('pause-subtitle');
const btnResume = getEl<HTMLButtonElement>('btn-resume');
const btnRestartModal = getEl<HTMLButtonElement>('btn-restart-modal');
const btnMenuPause = getEl<HTMLButtonElement>('btn-menu-pause');

const winModal = getEl<HTMLElement>('win-modal');
const winStats = getEl<HTMLElement>('win-stats');
const btnReplayWin = getEl<HTMLButtonElement>('btn-replay-win');
const btnMenuWin = getEl<HTMLButtonElement>('btn-menu-win');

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
  btnDelCheckpoint.classList.toggle('hidden', !snap.practiceMode || snap.checkpointsCount === 0);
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

    const playBtn = card.querySelector('button');
    if (playBtn) {
      playBtn.addEventListener('click', () => startLevel(level));
    }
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

// UI button wiring
btnMuteMenu.addEventListener('click', toggleMute);
btnMuteHud.addEventListener('click', toggleMute);
btnRestartHud.addEventListener('click', () => {
  winModal.classList.add('hidden');
  engine.restartFromStart();
});
btnPauseHud.addEventListener('click', () => engine.togglePause());
btnPracticeHud.addEventListener('click', () => {
  const isPrac = engine.togglePracticeMode();
  chkPracticeMenu.checked = isPrac;
});
btnCheckpoint.addEventListener('click', () => engine.placeManualCheckpoint());
btnDelCheckpoint.addEventListener('click', () => engine.removeLastCheckpoint());

btnResume.addEventListener('click', () => engine.setPaused(false));
btnRestartModal.addEventListener('click', () => engine.restartFromStart());
btnMenuPause.addEventListener('click', returnToMenu);

btnReplayWin.addEventListener('click', () => startLevel(activeLevel));
btnMenuWin.addEventListener('click', returnToMenu);

// Controls: Space, W, Up Arrow, Left Click, or Touch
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
  } else if (e.code === 'KeyX' && inGame) {
    engine.removeLastCheckpoint();
  }
});

window.addEventListener('keyup', (e) => {
  if (JUMP_KEYS.has(e.code)) {
    engine.handlePressUp();
  }
});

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
window.addEventListener('touchend', () => engine.handlePressUp());
window.addEventListener('touchcancel', () => engine.handlePressUp());

window.addEventListener('blur', () => engine.handlePressUp());
window.addEventListener('resize', () => engine.resize());

syncMuteUI();
renderLevelCards();
