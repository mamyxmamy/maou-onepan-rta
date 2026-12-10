// =========================================================================
// エントリーポイント：モジュール初期化・アセットプリロード・入力イベント・メインループ
// =========================================================================

import { STATE, MACHINES } from "./config.js?v=8";
import { game, runtime, initEnemyQueue } from "./state.js?v=45";
import { sound, vibrate } from "./sound.js?v=9";
import { preloadAssets } from "./assets.js?v=8";
import { initRenderer, renderFrame, getCanvasSize, spawnParticles } from "./renderer.js?v=45";
import { initReel, setReelGrid, clearPaylines } from "./reel.js?v=8";
import {
  dom,
  initDOM,
  applyTitleKeyVisual,
  renderMachinePicker,
  updateUnreadDot,
  updateHUD,
  bindModalAndUtilityEvents
} from "./ui.js?v=45";
import {
  startNewRun,
  stepIssenRush,
  resolveChoice,
  executeMaouOnePan,
  updateGameTick,
  releaseResumeGate
} from "./engine.js?v=45";

// 設計サイズ 430x764 を基準に、画面がそれより大きい端末では筐体ごと等比拡大する。
// 固定px指定の文字・ボタン・リール図柄まで一括で大きくし、相対的な小ささ（読めなさ）を防ぐ。
const DESIGN_W = 430;
const DESIGN_H = 764;
function fitStage() {
  const cab = document.getElementById("cabinet");
  if (!cab) return;
  const scale = Math.min(window.innerWidth / DESIGN_W, window.innerHeight / DESIGN_H);
  if (scale > 1.02) {
    cab.style.zoom = String(scale);
    cab.style.width = DESIGN_W + "px";
    cab.style.height = DESIGN_H + "px";
  } else {
    cab.style.zoom = "";
    cab.style.width = "";
    cab.style.height = "";
  }
}

// 生成画像プレート類の先読み（差し替え時のチラつき防止）
["push_blue", "push_issen", "push_seven", "push_god", "push_kessen", "push_retry", "push_kakusei", "push_onepan",
 "plate_hero", "plate_shura", "plate_god", "plate_result", "plate_choice", "plate_ranking", "plate_super_rush", "btn_start"
].forEach(n => { const i = new Image(); i.src = `assets/${n}.png`; });
{ const i = new Image(); i.src = "assets/god_cutin.jpg"; }
{ const i = new Image(); i.src = "assets/result_bg.jpg"; }
sound.preloadBgm();

function onPushDown(e) {
  if (e) e.preventDefault();
  sound.init();
  dom.pushBtn.classList.add("pressed");
  game.pushTaps++;

  if (game.state === STATE.STANDBY) {
    startNewRun();
    runtime.isHolding = true;
    return;
  }
  if (game.state === STATE.RESULT && !dom.retryBtn.disabled) {
    startNewRun();
    return;
  }
  if (game._resumeGate) {
    if (releaseResumeGate()) {
      runtime.isHolding = true;
      return;
    }
  }
  if (game.state === STATE.MAOU_CHARGE) {
    game.mult *= 1.05;
    game.shake = 4;
    sound.playAttack();
    vibrate([20]);
    const { cw, ch } = getCanvasSize();
    spawnParticles(cw * 0.5, ch * 0.44, "#fde047", 6);
    updateHUD();
    return;
  }
  if (game.state === STATE.MAOU_TIMING) {
    executeMaouOnePan();
    return;
  }
  if (game.state === STATE.ISSEN) {
    stepIssenRush();
    runtime.isHolding = true;
    return;
  }
  if (game.state === STATE.NORMAL || game.state === STATE.ST7) {
    runtime.isHolding = true;
    game.spinAccum = 0.15;
  }
}

function onPushUp() {
  dom.pushBtn.classList.remove("pressed");
  runtime.isHolding = false;
}

function bindInputEvents() {
  // 長押し時のコピー／画像保存などのコンテキストメニューを抑止（入力欄は除く）
  // capture段階で先に止める（要素側のハンドラより先に効かせる）
  const suppressMenu = e => {
    if (e.target.closest && e.target.closest("input, textarea")) return;
    e.preventDefault();
    e.stopPropagation();
  };
  document.addEventListener("contextmenu", suppressMenu, true);
  window.addEventListener("contextmenu", suppressMenu, true);
  document.addEventListener("selectstart", suppressMenu, true);
  window.addEventListener("dragstart", e => {
    if (e.target.closest("input, textarea")) return;
    e.preventDefault();
  });

  dom.pushBtn.addEventListener("pointerdown", onPushDown);
  window.addEventListener("pointerup", onPushUp);
  window.addEventListener("pointercancel", onPushUp);

  window.addEventListener("keydown", e => {
    if (e.code === "Space" && !e.repeat) {
      e.preventDefault();
      onPushDown();
    }
  });
  window.addEventListener("keyup", e => {
    if (e.code === "Space") onPushUp();
  });

  dom.startSeatBtn.addEventListener("click", () => startNewRun());
  dom.retryBtn.addEventListener("click", () => {
    if (!dom.retryBtn.disabled) startNewRun();
  });

  dom.machinePrev.addEventListener("click", () => {
    runtime.selectedMachineIdx = (runtime.selectedMachineIdx + MACHINES.length - 1) % MACHINES.length;
    renderMachinePicker();
  });
  dom.machineNext.addEventListener("click", () => {
    runtime.selectedMachineIdx = (runtime.selectedMachineIdx + 1) % MACHINES.length;
    renderMachinePicker();
  });

  let touchStartX = 0;
  dom.machinePicker.addEventListener("touchstart", e => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  dom.machinePicker.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 35) {
      runtime.selectedMachineIdx = (runtime.selectedMachineIdx + (dx < 0 ? 1 : MACHINES.length - 1)) % MACHINES.length;
      renderMachinePicker();
    }
  }, { passive: true });

  dom.choiceBtns.forEach(btn => {
    btn.addEventListener("click", () => resolveChoice(Number(btn.dataset.pick)));
  });
}

function boot() {
  try {
    fitStage();
    window.addEventListener("resize", fitStage);
    window.addEventListener("orientationchange", fitStage);
    initDOM();
    initRenderer();
    initReel();
    bindInputEvents();
    bindModalAndUtilityEvents();

    renderMachinePicker();
    updateUnreadDot();
    setReelGrid("BL", "READY...", "text-cyan-300");
    clearPaylines();
    initEnemyQueue();
    updateHUD();

    // 全23種のPNGアセットをプリロードし、完了後に待機KVと初期リール図柄を即反映
    preloadAssets().then(() => {
      applyTitleKeyVisual();
      if (game.state === STATE.STANDBY) {
        setReelGrid("BL", "READY...", "text-cyan-300");
        clearPaylines();
      }
    });

    let lastTime = performance.now();
    function mainLoop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      let effDt = dt;
      if (game.hitstop > 0) {
        game.hitstop = Math.max(0, game.hitstop - dt);
        effDt = dt * 0.06;
      }
      const speedMult = updateGameTick(effDt);
      renderFrame(now, dt, speedMult);
      requestAnimationFrame(mainLoop);
    }
    requestAnimationFrame(mainLoop);
  } catch (err) {
    console.error("Init error:", err);
  }
}

boot();
