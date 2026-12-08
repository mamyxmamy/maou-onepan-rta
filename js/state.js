// =========================================================================
// ゲーム状態管理・命数法フォーマット・称号判定・localStorage永続化
// =========================================================================

import { STORAGE_KEY, STATE, JP_UNITS, ENEMY_KEYS } from "./config.js";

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

export function getDamageTitle(dmg) {
  if (!Number.isFinite(dmg)) return { title: "開発者の想定をワンパンした", quote: "「Infinity!! 宇宙のメモリが足りない!!」", cls: "text-rainbow" };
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
    stats: { plays: 0, bestDmg: 0, bestTitle: "-", maxIssen: 0, maxSuper: 0, godCount: 0 }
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
  isSuperAT: false,
  superLoops: 0,
  specialCount: 0,
  issenCombo: 0,
  maxIssenThisRun: 0,
  st7Combo: 0,
  godCount: 0,
  pushTaps: 0,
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
  const power = Math.max(1, game.atk * game.mult);
  game.slumpLog.push({ g: game.games, val: Math.log10(power), marker });
}
