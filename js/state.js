// =========================================================================
// ゲーム状態管理・命数法フォーマット・称号判定・localStorage永続化
// =========================================================================

import { STORAGE_KEY, STATE, JP_UNITS, ENEMY_KEYS } from "./config.js?v=8";

export function formatJPNumber(num) {
  if (!Number.isFinite(num)) return "Infinity!!";
  if (num < 10000) return Math.floor(num).toLocaleString("ja-JP");
  if (num >= 1e76) {
    return `${(num / 1e68).toExponential(2).replace("+", "")}無量大数`;
  }
  const exp = Math.floor(Math.log10(num));
  const unitIdx = Math.min(JP_UNITS.length - 1, Math.floor(exp / 4));
  const divisor = Math.pow(10, unitIdx * 4);
  const main = Math.floor(num / divisor);
  if (unitIdx >= 1) {
    const rem = Math.floor((num % divisor) / Math.pow(10, (unitIdx - 1) * 4));
    if (rem > 0 && main < 1000) {
      return `${main}${JP_UNITS[unitIdx]}${rem}${JP_UNITS[unitIdx - 1]}`;
    }
  }
  return `${main.toLocaleString("ja-JP")}${JP_UNITS[unitIdx]}`;
}


// ===== Infinityの上（超越段階） =====
// 倍率は float 上限（約1.8e308）に当たると Infinity になるため、
// 1e300 ごとに段階（multTier）を上げて数え直し、実効値を log10 で保持する。
const MULT_TIER_EXP = 300;
const FLOAT_LOG10_MAX = 308.57;

export function multLog10() {
  return game.multTier * MULT_TIER_EXP + Math.log10(Math.max(1, game.mult));
}

export function powerLog10() {
  return Math.log10(Math.max(1, game.atk)) + multLog10();
}

export function applyMultGain(gain) {
  if (!(gain > 0)) return;
  const next = game.mult * gain;
  if (Number.isFinite(next) && next < 1e300) { game.mult = next; return; }
  const l = multLog10() + Math.log10(gain);
  const t = Math.floor(l / MULT_TIER_EXP);
  game.multTier = t;
  game.mult = Math.pow(10, l - t * MULT_TIER_EXP);
}

export function infinityRankOf(log10val) {
  if (log10val === Infinity) return 1;
  if (!Number.isFinite(log10val) || log10val < FLOAT_LOG10_MAX) return 0;
  return Math.floor((log10val - FLOAT_LOG10_MAX) / MULT_TIER_EXP) + 1;
}

export function formatBeyondInfinity(log10val) {
  // Infinity は最終単位として固定し、その後ろに通常の命数（万・億…無量大数）で
  // 超過分を数える。後ろの単位も上限（1e300）まで達したら Infinity^2 へ繰り上がる。
  const r = infinityRankOf(log10val);
  if (r <= 0) return "Infinity!!";
  const head = r > 1 ? `Infinity^${r}` : "Infinity";
  const base = FLOAT_LOG10_MAX + (r - 1) * MULT_TIER_EXP;
  const frac = Number.isFinite(log10val) ? Math.max(0, log10val - base) : 0;
  const trailing = Math.pow(10, frac);
  if (trailing >= 100) return `${head} ${formatJPNumber(trailing)}!!`;
  return `${head}!!`;
}

export function formatMultLog(log10val) {
  if (infinityRankOf(log10val) > 0) return formatBeyondInfinity(log10val);
  if (log10val < 76) return formatJPNumber(Math.pow(10, log10val));
  return `${Math.pow(10, log10val - 68).toExponential(2).replace("+", "")}無量大数`;
}

export function beyondInfinityParts(log10val) {
  const r = infinityRankOf(log10val);
  if (r <= 0) return null;
  const head = r > 1 ? `Infinity^${r}` : "Infinity";
  const base = FLOAT_LOG10_MAX + (r - 1) * MULT_TIER_EXP;
  const frac = Number.isFinite(log10val) ? Math.max(0, log10val - base) : 0;
  const trailing = Math.pow(10, frac);
  return { head, trailing: trailing >= 100 ? formatJPNumber(trailing) : null };
}

export function getDamageTitle(dmg, log10val) {
  const rank = infinityRankOf(typeof log10val === "number" ? log10val : (Number.isFinite(dmg) ? Math.log10(Math.max(1, dmg)) : Infinity));
  if (rank >= 3) return { title: "神の想定をワンパンした", quote: "「Infinityの果てで、神が土下座している」", cls: "text-rainbow" };
  if (rank === 2) return { title: "宇宙そのものをワンパンした", quote: "「宇宙のメモリの、その先へ!!」", cls: "text-rainbow" };
  if (rank === 1) return { title: "開発者の想定をワンパンした", quote: "「Infinity!! 宇宙のメモリが足りない!!」", cls: "text-rainbow" };
  if (dmg >= 1e68) return { title: "ゲームの計算上限を破壊した", quote: "「無量大数!? もう数字の意味が分からん!!」", cls: "text-rainbow" };
  if (dmg >= 1e60) return { title: "概念としての魔王を消去した", quote: "「……（存在ごと消滅）」", cls: "text-rainbow" };
  if (dmg >= 1e52) return { title: "ビッグバンをやり直した", quote: "「世界が最初から始まったぞ」", cls: "text-rainbow" };
  if (dmg >= 1e28) return { title: "銀河系をワンパンで畳んだ", quote: "「宇宙の広さってなんだっけ」", cls: "text-amber-300" };
  if (dmg >= 1e20) return { title: "太陽系を更地にした", quote: "「もう魔王とかどうでもいい」", cls: "text-amber-300" };
  if (dmg >= 1e16) return { title: "地球を真っ二つにした", quote: "「やりすぎだろバカ！！」", cls: "text-rose-400" };
  if (dmg >= 1e11) return { title: "大陸の地形を書き換えた", quote: "「地図を作り直さないと……」", cls: "text-emerald-400" };
  if (dmg >= 1e8) return { title: "魔王城を更地にした", quote: "「あ、俺のマイホームが……」", cls: "text-cyan-300" };
  return { title: "魔王にちょっと怒られた", quote: "「くすぐったいぞ、勇者よ」", cls: "text-zinc-200" };
}

function createDefaultSave() {
  return {
    unlocked: [],
    unread: false,
    custom: { lamp: "red", se: "kyuin", cutin: "std" },
    stats: { plays: 0, bestDmg: 0, bestTitle: "-", maxIssen: 0, maxSuper: 0, godCount: 0, totalGames: 0, lifeWeak: 0, lifeStrong: 0, lifeKakutei: 0, lifeIssen: 0, lifeSeven: 0, bestTimeSec: 0 }
  };
}

export function loadSave() {
  const def = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    return {
      unlocked: Array.isArray(p.unlocked) ? p.unlocked : [],
      unread: !!p.unread,
      custom: Object.assign({}, def.custom, p.custom || {}),
      stats: Object.assign({}, def.stats, p.stats || {})
    };
  } catch (e) {
    return def;
  }
}

export const saveData = loadSave();

export function persistSave() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  } catch (e) {}
}

export function resetSave() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {}
  Object.assign(saveData, createDefaultSave());
  return saveData;
}

// ランタイムUI状態
export const runtime = {
  selectedMachineIdx: 0,
  vibEnabled: true,
  isHolding: false,
  resetConfirm: false
};

// プレイ中のゲーム状態
export const game = {
  state: STATE.STANDBY,
  setting: 1,
  timeLeft: 30.0,
  stTimeLeft: 5.0,
  chargeTime: 3.0,
  ringProgress: 0,
  games: 0,
  level: 1,
  atk: 120,
  mult: 1,
  multTier: 0,
  finalLog10: 0,
  isSuperAT: false,
  superLoops: 0,
  specialCount: 0,
  issenCombo: 0,
  maxIssenThisRun: 0,
  maxSt7ThisRun: 0,
  _resumeGate: false,
  _gatePushArgs: null,
  st7Combo: 0,
  godCount: 0,
  runWeak: 0,
  runStrong: 0,
  runKakutei: 0,
  runIssen: 0,
  runSeven: 0,
  pushTaps: 0,
  runTime: 0,
  choiceTriggered: false,
  choiceAnswer: 0,
  lastJudge: "GOOD",
  finalDamage: 0,
  spinAccum: 0,
  // 擬似3Dスクロール＆アクション
  roadOffset: 0,
  swingProgress: 0,
  swingDir: 1,
  anomalyTimerBug: false,
  anomalyHeroGiant: false,
  enemies: [],
  splitEnemies: [],
  arcs: [],
  particles: [],
  dmgPopups: [],
  lvPopups: [],
  slumpLog: [],
  shake: 0,
  hitstop: 0,
  digitFlash: 0,
  digitText: "",
  hitTimes: [],
  _digitBest: 0,
  _digitAt: -10,
  maouZoom: 0,
  maouSplit: 0,
  galaxyBlast: 0
};

export function initEnemyQueue() {
  game.enemies = [];
  for (let i = 0; i < 4; i++) {
    game.enemies.push({
      key: ENEMY_KEYS[Math.floor(Math.random() * ENEMY_KEYS.length)],
      lane: [-0.66, 0, 0.66][Math.floor(Math.random() * 3)],
      z: 0.20 + i * 0.24
    });
  }
}

export function recordSlump(marker = null) {
  game.slumpLog.push({ g: game.games, val: powerLog10(), marker });
}
