// =========================================================================
// コア抽選ロジック＆ゲーム進行エンジン（Phase 3 演出・バランス最終調整版）
// （通常/上位AT・一閃RUSH・7揃いST・突発3択・6種違和感・魔王戦・引き戻し）
// ※厳守：UI破壊なし・先バレなし・時間上乗せなし（通常30.00s / 上位15.00s固定）
// =========================================================================

import { STATE, MACHINES, TEST_MODE } from "./config.js?v=8";
import {
  game,
  runtime,
  saveData,
  persistSave,
  initEnemyQueue,
  recordSlump,
  formatJPNumber,
  getDamageTitle,
  applyMultGain,
  multLog10,
  powerLog10,
  infinityRankOf,
  formatBeyondInfinity, formatMultLog
} from "./state.js?v=48";
import { sound, vibrate } from "./sound.js?v=9";
import {
  getCanvasSize,
  setCanvasJustInvert,
  triggerHeroSwing,
  slashFrontEnemy,
  spawnLevelUpPopup,
  spawnDamagePopup,
  spawnParticles
} from "./renderer.js?v=48";
import { setReelGrid, triggerReelReverseSpin } from "./reel.js?v=8";
import { submitScore } from "./ranking.js?v=8";
import {
  dom,
  flashLamps,
  getCutinText,
  showCutin,
  setPushMode,
  flashPushAnomalyLabel,
  unlockAchievement,
  updateHUD,
  drawSlumpGraph, showSuperIntro } from "./ui.js?v=48";

// 6種の違和感演出（特化・引き戻し濃厚）
export function triggerAnomaly() {
  const kind = Math.floor(Math.random() * 6);
  if (kind === 0) {
    // 1. 0.3秒BGM無音
    sound.silenceBgm(0.30);
  } else if (kind === 1) {
    // 2. タイマー一瞬 77.77 表示
    game.anomalyTimerBug = true;
    setTimeout(() => { game.anomalyTimerBug = false; }, 350);
  } else if (kind === 2) {
    // 3. リール1本だけ逆回転
    triggerReelReverseSpin();
  } else if (kind === 3) {
    // 4. 勇者一瞬2倍巨大化
    game.anomalyHeroGiant = true;
    setTimeout(() => { game.anomalyHeroGiant = false; }, 360);
  } else if (kind === 4) {
    // 5. 上部ランプ無音虹発光
    flashLamps(460, true);
  } else {
    // 6. PUSHボタン文字が一瞬「GOD / 脳汁」に変化
    flashPushAnomalyLabel();
  }
}

// 爽快感3点セット用ヘルパー（v26）
function registerHit() {
  // 直近2秒の攻撃密度で斬撃音の音程が上がる（密度が下がれば自然に戻る）
  if (!Array.isArray(game.hitTimes)) game.hitTimes = [];
  game.hitTimes.push(game.runTime);
  const cutoff = game.runTime - 2.0;
  while (game.hitTimes.length && game.hitTimes[0] < cutoff) game.hitTimes.shift();
  sound.playAttack(Math.min(16, game.hitTimes.length));
}
function celebrateDigit(d) {
  if (d < 4) return;
  if (game.runTime - (game._digitAt || 0) < 0.8) return;
  game._digitAt = game.runTime;
  game.digitFlash = 1;
  game.digitText = `桁UP!! 10^${d} 突破!!`;
  sound.playDigitUp();
}

export function startNewRun() {
  sound.init();
  setCanvasJustInvert(false);
  dom.titleOverlay.classList.add("hidden");
  dom.resultOverlay.classList.add("hidden");
  dom.choiceOverlay.classList.add("hidden");
  dom.blackoutOverlay.classList.add("hidden");
  dom.maouPrompt.classList.add("hidden");

  game.state = STATE.NORMAL;
  game.setting = 1 + Math.floor(Math.random() * 6);
  game.timeLeft = 30.0; // 通常ATは30.00秒固定（時間上乗せなし）
  game.stTimeLeft = 5.0;
  game.games = 0;
  game.level = 1;
  game.atk = 120;
  game.mult = 1;
  game.multTier = 0;
  game.finalLog10 = 0;
  game.isSuperAT = false;
  game.superLoops = 0;
  game.specialCount = 0;
  game.issenCombo = 0;
  game.maxIssenThisRun = 0;
  game.maxSt7ThisRun = 0;
  game._resumeGate = false;
  game._gatePushArgs = null;
  game.st7Combo = 0;
  game.godCount = 0;
  game.runWeak = 0;
  game.runStrong = 0;
  game.runKakutei = 0;
  game.runIssen = 0;
  game.runSeven = 0;
  game.pushTaps = 0;
  game.runTime = 0;
  game._digitBest = 0;
  game._digitAt = -10;
  game.hitTimes = [];
  game.hitstop = 0;
  game.digitFlash = 0;
  game.choiceTriggered = false;
  game._choiceRevealing = false;
  game.lastJudge = "GOOD";
  game.finalDamage = 0;
  game.spinAccum = 0;
  game.splitEnemies = [];
  game.arcs = [];
  game.particles = [];
  game.dmgPopups = [];
  game.lvPopups = [];
  game.slumpLog = [{ g: 0, val: 2, marker: null }];
  game.maouZoom = 0;
  game.maouSplit = 0;
  game.galaxyBlast = 0;
  initEnemyQueue();

  setPushMode("blue", "PUSH", "長押しオート", false);
  setReelGrid("BL", "爆走レベリング開始!!", "text-cyan-300");
  sound.startBgm("normal");
  updateHUD();
}

export function processNormalGame() {
  const m = MACHINES[runtime.selectedMachineIdx];
  game.games++;
  const expLv = Math.max(0, Math.floor(powerLog10()));
  const lvGain = game.isSuperAT ? 140 + expLv * 25 : 12 + expLv * 3;
  game.level += lvGain;
  game.atk += lvGain * 18;
  triggerHeroSwing();
  slashFrontEnemy();
  spawnLevelUpPopup(lvGain);
  if (game.games % 2 === 0) sound.playLevelUp();

  // 上位AT中はレア役合算1/10へ大幅強化
  const godR = game.isSuperAT ? m.godRate * 2 : m.godRate;
  const kakuteiR = game.isSuperAT ? (1 / 200) : m.kakuteiRate;
  const strongR = game.isSuperAT ? (1 / 24) : m.strongRate;
  const weakR = game.isSuperAT ? (1 / 19) : m.weakRate;
  const multBoost = game.isSuperAT ? 10 : 1;

  const roll = Math.random();

  // 1. ロングフリーズ（GOD）
  if (roll < godR) {
    triggerGodFreeze();
    return;
  }

  // 2. 確定役（中段チェリー：×100倍・特化100%）
  if (roll < godR + kakuteiR) {
    game.runKakutei++;
    if (Math.random() < 0.5) triggerAnomaly();
    sound.playKakutei();
    flashLamps(780, true);
    vibrate([80, 40, 200]);
    game.hitstop = Math.max(game.hitstop || 0, 0.08);
    const gain = 100 * multBoost;
    applyMultGain(gain);
    setReelGrid("MID_CHERRY", `中段チェリー!! ×${formatJPNumber(gain)}倍 & 特化直撃!!`, "text-rainbow");
    triggerHeroSwing("#e879f9");
    spawnDamagePopup(game.atk * game.mult);
    recordSlump("special");
    enterSpecialZone();
    return;
  }

  // 3. 強レア役（強チェリー / チャンス目：×5倍・特化40%）
  if (roll < godR + kakuteiR + strongR) {
    game.runStrong++;
    const willSpecial = Math.random() < (TEST_MODE ? 1.0 : 0.40);
    const isStrongCherry = Math.random() < 0.55;
    if (willSpecial) {
      if (Math.random() < 0.45) triggerAnomaly();
      sound.playKyuin(1);
      flashLamps(580);
      vibrate([60, 30, 140]);
    } else {
      sound.playRare();
      flashLamps(300);
    }
    const gain = 5 * multBoost;
    applyMultGain(gain);
    setReelGrid(
      isStrongCherry ? "STRONG_CHERRY" : "CHANCE",
      isStrongCherry ? `強チェリー!! ×${gain}倍!!` : `チャンス目!! ×${gain}倍!!`,
      "text-rose-400"
    );
    triggerHeroSwing("#fb7185");
    spawnDamagePopup(game.atk * game.mult);
    recordSlump();
    if (willSpecial) enterSpecialZone();
    return;
  }

  // 4. 弱レア役（弱チェリー / スイカ：×2倍・特化10%）
  if (roll < godR + kakuteiR + strongR + weakR) {
    game.runWeak++;
    const willSpecial = Math.random() < (TEST_MODE ? 0.60 : 0.10);
    const isSuika = Math.random() < 0.5;
    if (willSpecial && Math.random() < 0.5) triggerAnomaly();
    sound.playRare();
    flashLamps(240);
    const gain = 2 * multBoost;
    applyMultGain(gain);
    setReelGrid(
      isSuika ? "WM" : "WEAK_CHERRY",
      isSuika ? `スイカ!! ×${gain}倍!!` : `弱チェリー!! ×${gain}倍!!`,
      "text-emerald-400"
    );
    spawnDamagePopup(game.atk * game.mult);
    recordSlump();
    if (willSpecial) enterSpecialZone();
    return;
  }

  // 5. 通常攻撃（謎特化当選 0.2%）
  registerHit();
  // 小役はレア役と同じロールから台別確率で抽選（上位AT中は全確率アップ：小役2倍）
  const bellR = game.isSuperAT ? m.bellRate * 2 : m.bellRate;
  const replayR = game.isSuperAT ? m.replayRate * 2 : m.replayRate;
  const rareTotal = godR + kakuteiR + strongR + weakR;
  const nRole = roll < rareTotal + bellR ? "BL" : roll < rareTotal + bellR + replayR ? "RP" : "HAZURE";
  if (nRole === "BL") {
    // ベル揃い：そのゲームのEXPの+50%を追加で得る（小役として意味を持たせる）
    const bellBonus = Math.max(1, Math.round(lvGain * 0.5));
    game.level += bellBonus;
    game.atk += bellBonus * 18;
    setReelGrid("BL", `ベル揃い!! EXPボーナス +${bellBonus}`, "text-yellow-300");
  } else if (nRole === "RP") {
    // リプレイ揃い：残り時間+0.5秒（上位中は+0.2秒。戻しすぎると上位が終わらないため）
    const rpGain = game.isSuperAT ? 0.2 : 0.5;
    game.timeLeft += rpGain;
    setReelGrid("RP", `リプレイ揃い!! 残り時間+${rpGain}秒`, "text-sky-300");
  } else {
    setReelGrid(
      nRole,
      game.isSuperAT ? "裏・神覚醒ワープ中!!" : "爆速レベリング中...",
      game.isSuperAT ? "text-rainbow" : "text-cyan-300"
    );
  }
  if (game.games % 3 === 0) spawnDamagePopup(game.atk * game.mult);
  if (game.games % 8 === 0) recordSlump();

  if (Math.random() < (TEST_MODE ? 0.10 : 0.002)) {
    triggerAnomaly();
    sound.playKyuin(1);
    flashLamps(520, true);
    recordSlump("special");
    enterSpecialZone();
    return;
  }

  // 残り10秒未満で突発3択チャレンジ抽選
  if (!game.choiceTriggered && game.timeLeft < 10 && game.timeLeft > 2 && Math.random() < (TEST_MODE ? 1.0 : 0.05)) {
    game.choiceTriggered = true;
    enterChoiceChallenge();
  }
}

export function enterSpecialZone() {
  const m = MACHINES[runtime.selectedMachineIdx];
  game.specialCount++;
  if (Math.random() < m.issenShare) {
    game.runIssen++;
    game.state = STATE.ISSEN;
    game.issenCombo = 0;
    setPushMode("red", "一閃!!", "連打で倍々!!", true);
    showCutin(getCutinText("issen"), "red");
    sound.startBgm("special");
  } else {
    game.runSeven++;
    game.state = STATE.ST7;
    game.stTimeLeft = 5.0;
    game.st7Combo = 0;
    setPushMode("gold", "7揃いST", "長押しで7を狙え!!", true);
    showCutin(getCutinText("st7"), "gold");
    sound.startBgm(game.isSuperAT ? "super" : "special");
  }
  updateHUD();
}

export function stepIssenRush() {
  const m = MACHINES[runtime.selectedMachineIdx];
  const contRate = game.isSuperAT ? m.issenSuperCont : m.issenCont;
  game.issenCombo++;
  if (game.issenCombo > game.maxIssenThisRun) game.maxIssenThisRun = game.issenCombo;
  if (game.issenCombo >= 15) unlockAchievement("issen_15");

  // 段階加速：連数で1打の倍率が上がる（通常台 1-10連×5／11-20連×10／21-30連×20／31連〜×50）
  // 修羅・一閃verは専用ラダー（×10／×30／×100／×300）：一閃しかない分、1打を重くして総合で互角にする
  const gain = m.id === "shura"
    ? (game.issenCombo <= 10 ? 10 : game.issenCombo <= 20 ? 30 : game.issenCombo <= 30 ? 100 : 300)
    : (game.issenCombo <= 10 ? 5 : game.issenCombo <= 20 ? 10 : game.issenCombo <= 30 ? 20 : 50);
  const stageUp = game.issenCombo === 11 || game.issenCombo === 21 || game.issenCombo === 31;
  applyMultGain(gain);
  game.shake = stageUp ? 14 : 7;
  triggerHeroSwing("#facc15");
  slashFrontEnemy();
  sound.playIssen(game.issenCombo);
  vibrate([35]);
  flashLamps(220);
  spawnDamagePopup(game.mult, "倍率 ×");
  if (stageUp) {
    showCutin(`加速!! 1打×${gain}`, "red");
    flashLamps(700, true);
    setReelGrid("R7", `一閃加速!! 1打×${gain}に上昇!! (${game.issenCombo}連)`, "text-red-400");
  } else {
    setReelGrid("R7", `一閃 ${game.issenCombo}連!! 1打×${gain} (×${formatMultLog(multLog10())})`, "text-amber-300");
  }
  recordSlump();

  if (game.issenCombo >= 2 && Math.random() > contRate) {
    game.state = STATE.NORMAL;
    setPushMode(game.isSuperAT ? "rainbow" : "blue", "PUSH", "長押しオート", game.isSuperAT);
    sound.startBgm(game.isSuperAT ? "super" : "normal");
    if (!game.choiceTriggered && Math.random() < 0.15) {
      game.choiceTriggered = true;
      enterChoiceChallenge();
    }
  }
  updateHUD();
}

export function processST7Game() {
  game.games++;
  const expLv = Math.max(0, Math.floor(powerLog10()));
  triggerHeroSwing();
  slashFrontEnemy();
  const hitRate = TEST_MODE ? (1 / 3) : game.isSuperAT ? (1 / 12) : (1 / 15);
  if (Math.random() < hitRate) {
    game.st7Combo++;
    if (game.st7Combo > game.maxSt7ThisRun) game.maxSt7ThisRun = game.st7Combo;
    if (game.st7Combo >= 5) unlockAchievement("st7_5");
    const isRainbow7 = Math.random() < 0.15;
    const tierMult = 15 * Math.pow(2, game.st7Combo - 1);

    if (isRainbow7) {
      const gain = Math.max(100, tierMult * 4);
      const lvGain = 450 * game.st7Combo + expLv * 20;
      applyMultGain(gain);
      game.level += lvGain;
      game.atk += lvGain * 36;
      game.stTimeLeft = 5.0; // STタイマーのみリセット（メイン時間上乗せなし）
      sound.playKyuin(3, "triple");
      flashLamps(820, true);
      vibrate([80, 40, 80, 40, 200]);
      spawnLevelUpPopup(lvGain);
      setReelGrid("RB7", `虹7斜め揃い!! ×${formatJPNumber(gain)}倍!!`, "text-rainbow");
      showCutin(`虹7揃い!! ×${formatJPNumber(gain)}倍!!`, "rainbow");
      triggerHeroSwing("#e879f9");
      spawnDamagePopup(gain, "虹7 ×");
    } else {
      const lvGain = 120 * game.st7Combo + expLv * 10;
      applyMultGain(tierMult);
      game.level += lvGain;
      game.atk += lvGain * 24;
      game.stTimeLeft = 5.0; // STタイマーのみリセット（メイン時間上乗せなし）
      sound.playKyuin(2);
      flashLamps(500);
      vibrate([50, 30, 110]);
      spawnLevelUpPopup(lvGain);
      setReelGrid("R7", `赤7揃い(${game.st7Combo}連)!! ×${formatJPNumber(tierMult)}倍!!`, "text-amber-300");
      showCutin(`7揃い ${game.st7Combo}連!! ×${formatJPNumber(tierMult)}倍!!`, "gold");
      spawnDamagePopup(tierMult, "赤7 ×");
    }
    recordSlump("special");
  } else {
    registerHit();
    setReelGrid("HAZURE", game.isSuperAT ? "上位7揃いST消化中 (1/12)..." : "7揃いST消化中 (1/15)...", "text-amber-300");
  }
  updateHUD();
}

export function enterChoiceChallenge() {
  game.state = STATE.CHOICE;
  runtime.isHolding = false;
  game.choiceAnswer = Math.floor(Math.random() * 3);
  const navRate = game.isSuperAT ? 0.75 : (game.setting >= 5 ? 0.55 : game.setting >= 4 ? 0.25 : 0.08);
  const showNav = Math.random() < navRate;
  dom.choiceBtns.forEach((btn, idx) => {
    const nav = btn.querySelector(".choice-nav");
    nav.textContent = "▼ ココを押せ!!";
    nav.classList.toggle("hidden", !(showNav && idx === game.choiceAnswer));
  });
  dom.choiceOverlay.classList.remove("hidden");
  sound.playRare();
  updateHUD();
}

export function resolveChoice(pick) {
  if (game.state !== STATE.CHOICE || game._choiceRevealing) return;
  game._choiceRevealing = true;
  const correct = pick === game.choiceAnswer;
  // 答え合わせ演出：正解ボタンを強く光らせ、他のボタンを落としてから結果を出す
  const GLOW = ["ring-4", "ring-amber-300", "brightness-150", "scale-110", "z-10", "shadow-[0_0_26px_rgba(250,204,21,0.95)]"];
  dom.choiceBtns.forEach((btn, idx) => {
    if (idx === game.choiceAnswer) btn.classList.add(...GLOW);
    else if (idx === pick) btn.classList.add("opacity-40", "grayscale");
    else btn.classList.add("opacity-60");
  });
  if (correct) { sound.playKyuin(3); vibrate([50, 30, 120]); }
  else sound.playRare();
  setTimeout(() => {
    dom.choiceBtns.forEach(btn => btn.classList.remove(...GLOW, "opacity-40", "grayscale", "opacity-60"));
    dom.choiceOverlay.classList.add("hidden");
    game._choiceRevealing = false;
    if (correct) {
      unlockAchievement("choice_win");
      sound.playKakutei();
      flashLamps(900, true);
      vibrate([80, 40, 80, 40, 220]);
      game.hitstop = Math.max(game.hitstop || 0, 0.09);
      if (dom.superFlash) {
        dom.superFlash.classList.remove("super-flash-play");
        void dom.superFlash.offsetWidth;
        dom.superFlash.classList.add("super-flash-play");
      }
      applyMultGain(100);
      showCutin(getCutinText("choiceWin"), "rainbow");
      setReelGrid("RB7", "3択正解!! 倍率×100倍!!", "text-rainbow");
      spawnDamagePopup(game.atk * game.mult);
      recordSlump("special");
    } else {
      applyMultGain(2);
      showCutin("惜しい!! 参加賞 ×2倍", "gold");
    }
    game.state = STATE.FREEZE;
    armResumeGate(game.isSuperAT ? ["rainbow", "GOD PUSH", "裏・神覚醒RUSH!!", true] : ["blue", "PUSH", "長押しオート", false]);
  }, 700);
}

// フリーズ・3択後の再開ゲート：PUSHを押すまでメインタイマーは始まらない
export function armResumeGate(restoreArgs) {
  game._resumeGate = true;
  game._gatePushArgs = restoreArgs;
  setPushMode("blue", "PUSH", "押して再開!!", false);
  updateHUD();
}

export function releaseResumeGate() {
  if (!game._resumeGate) return false;
  game._resumeGate = false;
  game.state = STATE.NORMAL;
  sound.startBgm(game.isSuperAT ? "super" : "normal");
  const a = game._gatePushArgs;
  game._gatePushArgs = null;
  if (a) setPushMode(a[0], a[1], a[2], a[3]);
  updateHUD();
  return true;
}

export function triggerGodFreeze() {
  game.state = STATE.FREEZE;
  game.godCount++;
  runtime.isHolding = false;
  unlockAchievement("god_freeze");
  sound.playPuchun();
  vibrate([30]);

  dom.blackoutOverlay.classList.remove("hidden");
  dom.blackoutLine.classList.add("hidden");
  dom.blackoutText.classList.add("hidden");
  dom.blackoutSub.classList.add("hidden");

  setTimeout(() => dom.blackoutLine.classList.remove("hidden"), 900);
  setTimeout(() => {
    sound.playGodImpact();
    sound.playKakutei();
    vibrate([400]);
    dom.blackoutLine.classList.add("hidden");
    if (dom.blackoutImg) dom.blackoutImg.classList.remove("hidden");
    dom.blackoutText.textContent = "GOD 覚醒";
    showSuperIntro("GOD覚醒!! 倍率×7777 ＋ 桁ブースト ＋ 上位AT ＋ 30秒");
    dom.blackoutSub.textContent = "倍率×7777 ＋ 桁ブースト ＋ 上位AT確定 ＋ 残り時間+30秒";
    dom.blackoutText.classList.remove("hidden");
    dom.blackoutSub.classList.remove("hidden");
    flashLamps(1200, true);
  }, 1500);

  setTimeout(() => {
    dom.blackoutOverlay.classList.add("hidden");
    if (dom.blackoutImg) dom.blackoutImg.classList.add("hidden");
    const godDigitBonus = Math.min(30, Math.floor(multLog10() / 2));
    applyMultGain(7777);
    if (godDigitBonus > 0) applyMultGain(Math.pow(10, godDigitBonus));
    game.hitstop = Math.max(game.hitstop || 0, 0.12);
    game.timeLeft += 30;
    game.isSuperAT = true;
    game.superLoops = Math.max(1, game.superLoops);
    setReelGrid("GOD", "GOD揃い!! 倍率×7777＆桁ブースト!! 上位AT確定＋30秒!!", "text-rainbow");
    armResumeGate(["rainbow", "GOD PUSH", "裏・神覚醒RUSH!!", true]);
    sound.startBgm("super");
    recordSlump("god");
    updateHUD();
  }, 2700);
}

export function startMaouFinale() {
  game.state = STATE.MAOU_CHARGE;
  game.chargeTime = 1.2;
  game.ringProgress = 0;
  game.maouZoom = 0;
  game.maouSplit = 0;
  game.galaxyBlast = 0;
  runtime.isHolding = false;
  dom.maouPrompt.textContent = "魔王降臨!!";
  dom.maouPrompt.classList.remove("hidden");
  setPushMode("red", "決戦!!", "魔王降臨!!", true);
  setReelGrid("R7", "魔王城到達!! 決戦の時!!", "text-rose-400");
  updateHUD();
}

export function executeMaouOnePan() {
  if (game.state !== STATE.MAOU_TIMING) return;
  dom.maouPrompt.classList.add("hidden");

  const diff = Math.abs(game.ringProgress - 0.90);
  let judgeMult = 1;
  if (diff <= 0.09) {
    game.lastJudge = "JUST!!";
    judgeMult = 50;
    unlockAchievement("just_hit");
  } else if (diff <= 0.22) {
    game.lastJudge = "GREAT!";
    judgeMult = 5;
  } else if (diff <= 0.38) {
    game.lastJudge = "GOOD";
    judgeMult = 2;
  } else {
    game.lastJudge = "MISS";
    judgeMult = 1;
  }

  game.finalDamage = game.atk * game.mult * judgeMult;
  game.finalLog10 = powerLog10() + Math.log10(judgeMult);
  const fd = Math.floor(game.finalLog10);
  if (fd > (game._digitBest || 0)) { game._digitBest = fd; celebrateDigit(fd); }
  game.hitstop = judgeMult === 50 ? 0.16 : judgeMult === 5 ? 0.10 : judgeMult === 2 ? 0.07 : 0.045;
  game.state = STATE.MAOU_HITSTOP;
  sound.stopBgm();
  triggerHeroSwing("#ffffff");
  const { cw, ch } = getCanvasSize();

  if (judgeMult === 50) {
    // 仕様準拠：0.4秒完全無音＆モノクロ反転 → 銀河消滅演出＋超重低音
    setCanvasJustInvert(true);
    vibrate([50, 30, 50, 30, 460]);
    setTimeout(() => {
      setCanvasJustInvert(false);
      sound.playGodImpact();
      game.maouSplit = 1.0;
      game.galaxyBlast = 1.0;
      game.shake = 14;
      flashLamps(1050, true);
      spawnParticles(cw * 0.5, ch * 0.44, "#facc15", 36);
      spawnParticles(cw * 0.5, ch * 0.44, "#e879f9", 28);
      spawnDamagePopup(game.finalDamage);
      setTimeout(() => showResultScreen(), 880);
    }, 400);
  } else {
    sound.playKyuin(2);
    vibrate([120]);
    game.maouSplit = 1.0;
    game.shake = 8;
    spawnParticles(cw * 0.5, ch * 0.44, "#fb7185", 28);
    spawnDamagePopup(game.finalDamage);
    setTimeout(() => showResultScreen(), 650);
  }
}

export function showResultScreen() {
  game.state = STATE.RESULT;
  setCanvasJustInvert(false);
  recordSlump();

  unlockAchievement("first_clear");
  if (game.finalDamage >= 1e16) unlockAchievement("dmg_kei");
  if (game.finalDamage >= 1e68) unlockAchievement("dmg_muryo");
  if (game.pushTaps >= 150) unlockAchievement("push_150");
  if (game.superLoops >= 5) unlockAchievement("super_5");

  const t = getDamageTitle(game.finalDamage, game.finalLog10);
  dom.resTitle.textContent = t.title;
  dom.resTitle.className = `text-sm font-black leading-tight truncate ${t.cls}`;
  dom.resQuote.textContent = t.quote;
  dom.resDamage.textContent = infinityRankOf(game.finalLog10) > 0 ? formatBeyondInfinity(game.finalLog10) : formatJPNumber(game.finalDamage);
  dom.resGames.textContent = `${game.games}G`;
  dom.resIssen.textContent = `${game.maxIssenThisRun}連`;
  if (dom.resSt7) dom.resSt7.textContent = `${game.maxSt7ThisRun}連`;
  dom.resSuper.textContent = `${game.superLoops}ループ`;
  dom.resJudge.textContent = game.lastJudge;
  dom.resLv.textContent = `Lv.${formatJPNumber(game.level)}`;
  const mlNow = multLog10();
  if (infinityRankOf(mlNow) > 0) {
    const parts = formatBeyondInfinity(mlNow).split(" ");
    dom.resMult.innerHTML = `×${parts[0]}<br>${parts.slice(1).join(" ")}`;
  } else {
    dom.resMult.textContent = `×${formatMultLog(mlNow)}`;
  }
  const fmtTime = (sec) => { const m = Math.floor(sec / 60); return m > 0 ? `${m}分${(sec % 60).toFixed(1)}秒` : `${sec.toFixed(1)}秒`; };
  dom.resTime.textContent = fmtTime(game.runTime);
  dom.resSetting.textContent = `設定${game.setting}`;
  dom.resSetting.className = game.setting >= 6 ? "text-rainbow" : game.setting === 5 ? "text-amber-300" : game.setting === 4 ? "text-zinc-100" : "text-zinc-400";

  // 今回の実績確率（小役カウンタから算出）
  if (dom.resRates) {
    const G = Math.max(1, game.games);
    const rate = (n) => n > 0 ? `1/${(G / n).toFixed(1)}` : "―";
    const rowR = (k, n, cls) => `<div class="flex justify-between"><span>${k}</span><span class="${cls || "text-white"}">${rate(n)}<span class="text-zinc-500 text-[9px]"> (${n}回)</span></span></div>`;
    const rareTotal = game.runWeak + game.runStrong + game.runKakutei + game.godCount;
    dom.resRates.innerHTML =
      rowR("レア役合算", rareTotal, "text-amber-300") +
      rowR("弱レア役（弱チェリー/スイカ）", game.runWeak) +
      rowR("強レア役（強チェリー/チャンス目）", game.runStrong) +
      rowR("確定役（中段チェリー）", game.runKakutei, "text-fuchsia-300") +
      rowR("GOD（ロングフリーズ）", game.godCount, "text-rainbow") +
      rowR("一閃RUSH突入", game.runIssen, "text-rose-300") +
      rowR("7揃いST突入", game.runSeven, "text-yellow-300");
  }
  setPushMode("", "もう1回!!", "叩いて再戦!!", false);

  // 設定示唆トロフィー（右上）
  dom.resTrophy.classList.add("hidden");
  if (game.setting === 6) {
    dom.resTrophy.textContent = "🏆 虹(設定6)";
    dom.resTrophy.className = "px-2 py-1 rounded-lg border border-white bg-zinc-900 text-rainbow text-[10px] font-black shrink-0";
  } else if (game.setting === 5) {
    dom.resTrophy.textContent = "🏆 金(5以上)";
    dom.resTrophy.className = "px-2 py-1 rounded-lg border border-amber-400 bg-amber-950/75 text-amber-300 text-[10px] font-black shrink-0";
  } else if (game.setting >= 4) {
    dom.resTrophy.textContent = "🏆 銀(4以上)";
    dom.resTrophy.className = "px-2 py-1 rounded-lg border border-zinc-400 bg-zinc-800 text-zinc-200 text-[10px] font-black shrink-0";
  } else if (game.setting >= 2 && Math.random() < 0.55) {
    dom.resTrophy.textContent = "🏆 銅(2以上)";
    dom.resTrophy.className = "px-2 py-1 rounded-lg border border-orange-500 bg-orange-950/75 text-orange-300 text-[10px] font-black shrink-0";
  }

  // 引き戻し（上位ATツラヌキ）抽選
  let comebackRate = game.isSuperAT ? 0.50 : game.finalDamage >= 1e16 ? 0.75 : game.finalDamage >= 1e12 ? 0.50 : 0.25;
  comebackRate = Math.min(0.92, comebackRate + (game.setting - 1) * 0.035);
  if (TEST_MODE) comebackRate = 0.95;
  const willComeback = Math.random() < comebackRate;

  const bestLog10 = saveData.stats.bestLog10 || (saveData.stats.bestDmg > 0 ? Math.log10(saveData.stats.bestDmg) : 0);
  const isNew = game.finalLog10 > bestLog10;
  dom.resNewRecord.classList.toggle("hidden", !isNew);
  if (!willComeback) {
    if (game.specialCount === 0 && game.superLoops === 0) unlockAchievement("kakenuke");
    saveData.stats.plays++;
    saveData.stats.totalGames = (saveData.stats.totalGames || 0) + game.games;
    saveData.stats.lifeWeak = (saveData.stats.lifeWeak || 0) + game.runWeak;
    saveData.stats.lifeStrong = (saveData.stats.lifeStrong || 0) + game.runStrong;
    saveData.stats.lifeKakutei = (saveData.stats.lifeKakutei || 0) + game.runKakutei;
    saveData.stats.lifeIssen = (saveData.stats.lifeIssen || 0) + game.runIssen;
    saveData.stats.lifeSeven = (saveData.stats.lifeSeven || 0) + game.runSeven;
    if (isNew) {
      saveData.stats.bestDmg = Number.isFinite(game.finalDamage) ? game.finalDamage : Number.MAX_VALUE;
      saveData.stats.bestLog10 = game.finalLog10;
      saveData.stats.bestTitle = t.title;
    }
    if (game.maxIssenThisRun > saveData.stats.maxIssen) saveData.stats.maxIssen = game.maxIssenThisRun;
    if (game.runTime > 0 && (saveData.stats.bestTimeSec === 0 || game.runTime < saveData.stats.bestTimeSec)) {
      saveData.stats.bestTimeSec = game.runTime;
      dom.resTime.textContent += " ★ベスト";
    }
    if (game.superLoops > saveData.stats.maxSuper) saveData.stats.maxSuper = game.superLoops;
    saveData.stats.godCount += game.godCount;
    persistSave();
    submitScore({
      machineIdx: runtime.selectedMachineIdx,
      finalDamage: game.finalDamage,
      finalLog10: game.finalLog10,
      games: game.games,
      maxIssen: game.maxIssenThisRun,
      superLoops: game.superLoops
    }).catch(() => {});
  }

  // 0.6秒間の誤タップ防止ロック（引き戻し時は0.5秒後にプチュン割込）
  dom.retryBtn.disabled = true;
  dom.resultOverlay.classList.remove("hidden");
  drawSlumpGraph();

  if (willComeback) {
    if (Math.random() < 0.4) triggerAnomaly();
    setTimeout(() => {
      if (game.state !== STATE.RESULT) return;
      triggerComebackUpperAT();
    }, 500);
  } else {
    setTimeout(() => { dom.retryBtn.disabled = false; }, 600);
  }
}

export function triggerComebackUpperAT() {
  dom.resultOverlay.classList.add("hidden");
  game.state = STATE.FREEZE;
  sound.playPuchun();
  vibrate([30]);

  dom.blackoutOverlay.classList.remove("hidden");
  dom.blackoutLine.classList.add("hidden");
  dom.blackoutText.classList.add("hidden");
  dom.blackoutSub.classList.add("hidden");

  setTimeout(() => {
    sound.playGodImpact();
    sound.playKakutei();
    vibrate([400]);
    dom.blackoutText.textContent = "まだ終わらねぇ!!";
    dom.blackoutSub.textContent = "裏・神覚醒RUSH 突入 (15.00秒固定)";
    dom.blackoutText.classList.remove("hidden");
    dom.blackoutSub.classList.remove("hidden");
    flashLamps(1000, true);
  }, 600);

  setTimeout(() => {
    dom.blackoutOverlay.classList.add("hidden");
    showSuperIntro(`裏・神覚醒RUSH 突入!! (${game.superLoops + 1}ループ目)`);
    game.isSuperAT = true;
    game.superLoops++;
    if (game.superLoops >= 5) unlockAchievement("super_5");
    game.timeLeft = 15.0; // 上位ATは15.00秒固定（時間上乗せなし）
    game.choiceTriggered = false;
    initEnemyQueue();
    recordSlump("super");
    armResumeGate(["rainbow", "神覚醒", "裏・神覚醒RUSH!!", true]);
    setReelGrid("RB7", `裏・神覚醒RUSH (${game.superLoops}ループ目)!!`, "text-rainbow");
    sound.startBgm("super");
    updateHUD();
  }, 1650);
}

export function updateGameTick(dt) {
  if (game.state !== STATE.RESULT) game.runTime += dt;
  const speedMult = game.isSuperAT ? 3.5
    : (game.state === STATE.ISSEN || game.state === STATE.ST7) ? 2.4
    : (game.timeLeft <= 10 && game.state === STATE.NORMAL) ? 1.6
    : 1.0;

  if (game.state === STATE.NORMAL) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      startMaouFinale();
    } else if (runtime.isHolding) {
      game.spinAccum += dt;
      if (game.spinAccum >= 0.15) {
        game.spinAccum -= 0.15;
        processNormalGame();
      }
    }
    updateHUD();
  } else if (game.state === STATE.ST7) {
    game.stTimeLeft -= dt;
    if (game.stTimeLeft <= 0) {
      game.state = STATE.NORMAL;
      setPushMode(game.isSuperAT ? "rainbow" : "blue", "PUSH", "長押しオート", game.isSuperAT);
      sound.startBgm(game.isSuperAT ? "super" : "normal");
      if (!game.choiceTriggered && Math.random() < 0.15) {
        game.choiceTriggered = true;
        enterChoiceChallenge();
      }
    } else if (runtime.isHolding) {
      game.spinAccum += dt;
      if (game.spinAccum >= 0.15) {
        game.spinAccum -= 0.15;
        processST7Game();
      }
    }
    updateHUD();
  } else if (game.state === STATE.ISSEN && runtime.isHolding) {
    game.spinAccum += dt;
    if (game.spinAccum >= 0.13) {
      game.spinAccum -= 0.13;
      stepIssenRush();
    }
  } else if (game.state === STATE.MAOU_CHARGE) {
    game.chargeTime -= dt;
    game.maouZoom = Math.min(1, game.maouZoom + dt * 1.45);
    if (Math.random() < 0.65) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 68 + Math.random() * 54;
      const { cw, ch } = getCanvasSize();
      const mx = cw * 0.5;
      const my = ch * 0.44;
      game.particles.push({
        x: mx + Math.cos(ang) * dist,
        y: my + Math.sin(ang) * dist,
        vx: -Math.cos(ang) * 4.2,
        vy: -Math.sin(ang) * 4.2,
        size: 3,
        color: "#facc15",
        life: 0.72
      });
    }
    if (game.chargeTime <= 0) {
      game.state = STATE.MAOU_TIMING;
      game.ringProgress = 0;
      dom.maouPrompt.textContent = "リングに合わせてPUSH!!";
      setPushMode("rainbow", "ワンパン!!", "今だ!! 叩け!!", true);
    }
    updateHUD();
  } else if (game.state === STATE.MAOU_TIMING) {
    game.ringProgress += dt * 0.95;
    if (game.ringProgress >= 1.25) {
      executeMaouOnePan();
    }
  }

  const isRunning = game.state === STATE.NORMAL || game.state === STATE.ISSEN || game.state === STATE.ST7 || game.state === STATE.STANDBY;
  if (isRunning) {
    game.roadOffset = (game.roadOffset + dt * 1.18 * speedMult) % 1;
    game.enemies.forEach(en => {
      en.z -= dt * 0.44 * speedMult;
      if (en.z < 0.08) en.z = 0.08;
    });
  }

  if (game.swingProgress > 0) game.swingProgress = Math.max(0, game.swingProgress - dt * 6.5);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 32);

  if (game.digitFlash > 0) game.digitFlash = Math.max(0, game.digitFlash - dt * 1.1);
  const dNow = Math.floor(Math.max(powerLog10(), multLog10()));
  if (dNow > (game._digitBest || 0)) { game._digitBest = dNow; celebrateDigit(dNow); }

  return speedMult;
}
