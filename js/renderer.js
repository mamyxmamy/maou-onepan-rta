// =========================================================================
// 擬似3Dハイスピード液晶レンダラー（Phase 3：JUST銀河消滅演出・モノクロ反転対応）
// （ロード・迫る魔王城・背面ダッシュ勇者・武器3段階進化・敵行列＆真っ二つ・魔王戦）
// =========================================================================

import { STATE, ENEMY_KEYS } from "./config.js?v=8";
import { game, initEnemyQueue, formatJPNumber } from "./state.js?v=42";
import { HERO_SPRITES, ENEMY_SPRITES, SPRITE_MAOU } from "./sprites.js?v=8";
import { getAssetImage } from "./assets.js?v=8";

let lcdContainer = null;
let canvas = null;
let ctx2d = null;
let cw = 360;
let ch = 260;

export function getCanvasSize() {
  return { cw, ch };
}

export function setCanvasJustInvert(active) {
  if (canvas) {
    canvas.classList.toggle("just-invert", Boolean(active));
  }
}

export function resizeCanvas() {
  if (!lcdContainer || !canvas) return;
  const rect = lcdContainer.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    // 描画は設計幅390px基準に正規化し、CSSで実サイズへ拡大する。
    // 実ピクセル基準だと広い／縦長い画面でキャラや数字が相対的に小さくなり爽快感が落ちるため。
    cw = 390;
    ch = Math.max(200, Math.round(cw * rect.height / rect.width));
    canvas.width = cw;
    canvas.height = ch;
  }
}

export function initRenderer() {
  lcdContainer = document.getElementById("lcd-container");
  canvas = document.getElementById("battle-canvas");
  ctx2d = canvas.getContext("2d");

  if (typeof ResizeObserver !== "undefined" && lcdContainer) {
    new ResizeObserver(resizeCanvas).observe(lcdContainer);
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
}

export function project3D(lane, z) {
  const vpX = cw * 0.5;
  const vpY = ch * 0.34;
  const depth = Math.pow(1 - Math.max(0, Math.min(1, z)), 1.9);
  const y = vpY + depth * (ch * 0.58);
  const halfRoadW = cw * (0.04 + depth * 0.44);
  const x = vpX + lane * halfRoadW;
  const scale = 0.20 + depth * 1.12;
  return { x, y, scale, depth };
}

export function triggerHeroSwing(boostColor = null) {
  game.swingProgress = 1.0;
  game.swingDir *= -1;
  const tier = game.level >= 1000000 ? 3 : game.level >= 1000 ? 2 : 1;
  game.arcs.push({
    dir: game.swingDir,
    tier,
    color: boostColor || (tier === 3 ? "#e879f9" : tier === 2 ? "#facc15" : "#38bdf8"),
    life: 1.0
  });
}

export function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 2.0 + Math.random() * 5.0;
    game.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 1.2,
      size: 2.5 + Math.random() * 3.2,
      color,
      life: 1.0
    });
  }
}

function getEnemyDrawSource(key) {
  return getAssetImage(`enemy_${key}`) || ENEMY_SPRITES[key];
}

export function slashFrontEnemy() {
  if (game.enemies.length === 0) initEnemyQueue();
  game.enemies.sort((a, b) => a.z - b.z);
  const target = game.enemies.shift();
  const pos = project3D(target.lane, Math.min(0.42, target.z));
  const sprite = getEnemyDrawSource(target.key);
  const isPng = Boolean(sprite.naturalWidth);
  const baseW = isPng ? sprite.naturalWidth : sprite.width;
  const baseH = isPng ? sprite.naturalHeight : sprite.height;
  const norm = isPng ? 0.54 : 1.0;

  game.splitEnemies.push({
    sprite,
    isPng,
    srcW: baseW,
    srcH: baseH,
    x: pos.x,
    y: pos.y - baseH * norm * pos.scale * 0.48,
    scale: Math.max(0.65, pos.scale) * norm,
    life: 1.0
  });
  spawnParticles(pos.x, pos.y - 16, "#facc15", 10);

  game.enemies.push({
    key: ENEMY_KEYS[Math.floor(Math.random() * ENEMY_KEYS.length)],
    lane: [-0.66, 0, 0.66][Math.floor(Math.random() * 3)],
    z: 0.96 + Math.random() * 0.04
  });
}

export function spawnLevelUpPopup(lvGain) {
  const hx = cw * 0.5;
  const hy = ch * 0.65;
  game.lvPopups.push({
    x: hx + (Math.random() - 0.5) * 44,
    y: hy,
    text: lvGain > 1 ? `LEVEL UP!! +${lvGain}` : "LEVEL UP!!",
    isRainbow: game.level >= 1000000,
    life: 1.0
  });
  spawnParticles(hx, hy + 8, "#fde047", 5);
}

export function spawnDamagePopup(val, prefix = "") {
  const text = prefix + formatJPNumber(val);
  let tier = "white";
  if (val >= 1e52) tier = "rainbow";
  else if (val >= 1e16) tier = "gold";
  else if (val >= 1e12) tier = "red";
  else if (val >= 1e8) tier = "yellow";

  game.dmgPopups.push({
    x: cw * (0.34 + Math.random() * 0.32),
    y: ch * (0.32 + Math.random() * 0.22),
    text,
    tier,
    life: 1.0
  });
}

function drawMaouCastleFallback(vpX, vpY, progress) {
  const s = 0.34 + progress * 1.12;
  ctx2d.save();
  ctx2d.translate(vpX, vpY + 2);
  ctx2d.scale(s, s);
  ctx2d.fillStyle = "#090414";
  ctx2d.strokeStyle = game.isSuperAT ? "#e879f9" : "#9333ea";
  ctx2d.lineWidth = 1.6;

  ctx2d.beginPath();
  ctx2d.moveTo(-50, 0);
  ctx2d.lineTo(-46, -24);
  ctx2d.lineTo(-35, -24);
  ctx2d.lineTo(-31, -46);
  ctx2d.lineTo(-22, -26);
  ctx2d.lineTo(-14, -30);
  ctx2d.lineTo(0, -68);
  ctx2d.lineTo(14, -30);
  ctx2d.lineTo(22, -26);
  ctx2d.lineTo(31, -46);
  ctx2d.lineTo(35, -24);
  ctx2d.lineTo(46, -24);
  ctx2d.lineTo(50, 0);
  ctx2d.closePath();
  ctx2d.fill();
  ctx2d.stroke();

  ctx2d.fillStyle = "#ff2a55";
  ctx2d.fillRect(-3, -46, 6, 9);
  ctx2d.fillRect(-29, -33, 3, 5);
  ctx2d.fillRect(26, -33, 3, 5);
  ctx2d.restore();
}

function drawBackHeroAndWeapon(now, speedMult) {
  const hx = cw * 0.5;
  const hy = ch * 0.81 + Math.sin(now * 0.024 * Math.min(2.2, speedMult)) * 2.5;
  const tier = game.level >= 1000000 ? 3 : game.level >= 1000 ? 2 : 1;
  const frameInterval = Math.max(45, 110 / Math.max(1, speedMult * 0.85));
  const dashFrame = Math.floor(now / frameInterval) % 2;
  const scale = game.anomalyHeroGiant ? 2.1 : 1.28;

  if (tier >= 2) {
    ctx2d.save();
    ctx2d.globalAlpha = 0.35 + Math.sin(now * 0.02) * 0.15;
    ctx2d.fillStyle = tier === 3 ? `hsl(${(now * 0.4) % 360}, 95%, 62%)` : "#facc15";
    ctx2d.beginPath();
    ctx2d.ellipse(hx, hy + 28 * scale, 28 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx2d.fill();
    ctx2d.restore();
  }

  if (tier === 3) {
    const wingsImg = getAssetImage("hero_wings_rainbow");
    if (wingsImg) {
      ctx2d.save();
      ctx2d.imageSmoothingEnabled = true;
      ctx2d.globalAlpha = 0.88 + Math.sin(now * 0.018) * 0.12;
      const ww = 148 * scale;
      const wh = 118 * scale;
      ctx2d.drawImage(wingsImg, hx - ww / 2, hy - wh * 0.62, ww, wh);
      ctx2d.restore();
    } else {
      ctx2d.save();
      ctx2d.translate(hx, hy - 8);
      ctx2d.globalAlpha = 0.78 + Math.sin(now * 0.018) * 0.18;
      const wg = ctx2d.createLinearGradient(-70, -32, 70, 16);
      wg.addColorStop(0, "#38bdf8");
      wg.addColorStop(0.5, "#facc15");
      wg.addColorStop(1, "#e879f9");
      ctx2d.fillStyle = wg;
      ctx2d.beginPath();
      ctx2d.moveTo(-10, -4);
      ctx2d.lineTo(-70, -36);
      ctx2d.lineTo(-48, 2);
      ctx2d.lineTo(-58, 22);
      ctx2d.lineTo(-14, 10);
      ctx2d.closePath();
      ctx2d.fill();
      ctx2d.beginPath();
      ctx2d.moveTo(10, -4);
      ctx2d.lineTo(70, -36);
      ctx2d.lineTo(48, 2);
      ctx2d.lineTo(58, 22);
      ctx2d.lineTo(14, 10);
      ctx2d.closePath();
      ctx2d.fill();
      ctx2d.restore();
    }
  }

  const heroSheet = getAssetImage("hero_run12");
  if (heroSheet) {
    // 12コマ生成シート（等身騎士・頭上ペンデュラム剣）で描画。足元は旧スプライトの接地位置に合わせる
    const CELL = 384;
    const fi = Math.floor(now / Math.max(30, frameInterval * 0.55)) % 12;
    const DH = 114 * scale;
    ctx2d.imageSmoothingEnabled = true;
    ctx2d.drawImage(
      heroSheet,
      fi * CELL, 0, CELL, CELL,
      hx - DH / 2,
      hy + 39 * scale - DH * 0.97,
      DH,
      DH
    );
  } else {
    const heroPng = getAssetImage(dashFrame === 0 ? "hero_back_run1" : "hero_back_run2");
    const sprite = heroPng || HERO_SPRITES[tier][dashFrame];
    const sw = heroPng ? 78 : sprite.width;
    const sh = heroPng ? 78 : sprite.height;

    // 完全な後ろ姿で描画（反転なし）
    ctx2d.imageSmoothingEnabled = Boolean(heroPng);
    ctx2d.save();
    ctx2d.translate(hx, hy);
    ctx2d.drawImage(
      sprite,
      -(sw * scale) / 2,
      -(sh * scale) / 2,
      sw * scale,
      sh * scale
    );
    ctx2d.restore();

    // 剣は常時左右にブンブン振る（攻撃時は従来の大振り優先）
    const startA = game.swingDir > 0 ? -2.25 : 0.65;
    const endA = game.swingDir > 0 ? 0.65 : -2.25;
    const t = 1 - game.swingProgress;
    let ang;
    if (game.swingProgress > 0) {
      ang = startA + (endA - startA) * t;
    } else {
      const interval = game.isSuperAT ? 165 : 250;
      const phase = now % (interval * 2);
      const dir = phase < interval ? 1 : -1;
      const p = (phase % interval) / interval;
      const eased = 1 - Math.pow(1 - p, 2);
      const s = dir > 0 ? -2.25 : 0.65;
      const e = dir > 0 ? 0.65 : -2.25;
      ang = s + (e - s) * eased;
    }

    const weaponKey = tier === 3 ? "weapon_lv3_rainbow" : tier === 2 ? "weapon_lv2_gold" : "weapon_lv1_iron";
    const weaponPng = getAssetImage(weaponKey);

    ctx2d.save();
    ctx2d.translate(hx + 18 * scale, hy - 4 * scale);
    ctx2d.rotate(ang);

    if (weaponPng) {
      ctx2d.imageSmoothingEnabled = true;
      const wSize = (tier === 3 ? 72 : tier === 2 ? 62 : 52) * scale;
      ctx2d.drawImage(weaponPng, -wSize * 0.14, -wSize * 0.5, wSize, wSize);
    } else {
      const bladeLen = tier === 3 ? 56 : tier === 2 ? 46 : 36;
      const bladeW = tier === 3 ? 10 : tier === 2 ? 7.5 : 5;
      ctx2d.fillStyle = "#78350f";
      ctx2d.fillRect(-6, -2.5, 10, 5);
      ctx2d.fillStyle = "#facc15";
      ctx2d.fillRect(2, -9, 4, 18);
      if (tier === 3) {
        const bg = ctx2d.createLinearGradient(6, 0, 6 + bladeLen, 0);
        bg.addColorStop(0, "#38bdf8");
        bg.addColorStop(0.45, "#facc15");
        bg.addColorStop(1, "#ff2a55");
        ctx2d.fillStyle = bg;
        ctx2d.shadowColor = "#e879f9";
        ctx2d.shadowBlur = 14;
      } else if (tier === 2) {
        ctx2d.fillStyle = "#fde047";
        ctx2d.shadowColor = "#facc15";
        ctx2d.shadowBlur = 9;
      } else {
        ctx2d.fillStyle = "#e2e8f0";
      }
      ctx2d.beginPath();
      ctx2d.moveTo(6, -bladeW / 2);
      ctx2d.lineTo(6 + bladeLen - 8, -bladeW / 2);
      ctx2d.lineTo(6 + bladeLen, 0);
      ctx2d.lineTo(6 + bladeLen - 8, bladeW / 2);
      ctx2d.lineTo(6, bladeW / 2);
      ctx2d.closePath();
      ctx2d.fill();
    }
    ctx2d.restore();
  }
}

// 魔王ワンパン JUST（×50）銀河消滅演出（超新星リング＋銀河渦＋星屑フラッシュ）
function drawGalaxyAnnihilation(now, dt) {
  if (game.galaxyBlast <= 0) return;
  const cx = cw * 0.5;
  const cy = ch * 0.44;
  const prog = 1 - game.galaxyBlast;
  const maxR = Math.hypot(cw, ch) * 0.88;

  ctx2d.save();
  // 1. 銀河渦＆超新星ホワイトアウト
  const grad = ctx2d.createRadialGradient(cx, cy, 4, cx, cy, maxR * (0.25 + prog * 0.95));
  grad.addColorStop(0, `rgba(255, 255, 255, ${game.galaxyBlast * 0.95})`);
  grad.addColorStop(0.28, `rgba(250, 204, 21, ${game.galaxyBlast * 0.72})`);
  grad.addColorStop(0.62, `rgba(192, 132, 252, ${game.galaxyBlast * 0.55})`);
  grad.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx2d.globalCompositeOperation = "screen";
  ctx2d.fillStyle = grad;
  ctx2d.fillRect(0, 0, cw, ch);

  // 2. 拡張衝撃波リング（2重）
  [1.0, 0.72].forEach((mult, idx) => {
    ctx2d.strokeStyle = idx === 0 ? "#ffffff" : `hsl(${(now * 0.6) % 360}, 100%, 68%)`;
    ctx2d.lineWidth = (idx === 0 ? 8 : 5) * game.galaxyBlast;
    ctx2d.globalAlpha = game.galaxyBlast;
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, 18 + prog * maxR * mult, 0, Math.PI * 2);
    ctx2d.stroke();
  });

  // 3. 銀河スパークレイ
  const rays = 16;
  ctx2d.lineWidth = 3 * game.galaxyBlast;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + prog * 1.4;
    ctx2d.strokeStyle = `hsl(${(i * 22 + now * 0.5) % 360}, 100%, 72%)`;
    ctx2d.beginPath();
    ctx2d.moveTo(cx + Math.cos(a) * (12 + prog * 40), cy + Math.sin(a) * (12 + prog * 40));
    ctx2d.lineTo(cx + Math.cos(a) * (60 + prog * maxR), cy + Math.sin(a) * (60 + prog * maxR));
    ctx2d.stroke();
  }
  ctx2d.restore();

  game.galaxyBlast = Math.max(0, game.galaxyBlast - dt * 1.35);
}

export function renderFrame(now, dt, speedMult) {
  if (!ctx2d) return;

  const vpX = cw * 0.5;
  const vpY = ch * 0.34;
  ctx2d.save();
  if (game.shake > 0) {
    ctx2d.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }

  // 1 & 2. 上部背景（暗紫雷雲＆迫る魔王城PNGを0秒に向けてズームイン / 未ロード時はフォールバック）
  const maxT = game.isSuperAT ? 15.0 : 30.0;
  const castleProg = game.state === STATE.STANDBY ? 0.15 : Math.max(0, Math.min(1, 1 - game.timeLeft / maxT));
  const skyPng = getAssetImage("bg_castle_sky");

  if (skyPng) {
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.rect(0, 0, cw, vpY + 8);
    ctx2d.clip();
    const zoom = 1.0 + castleProg * 0.38;
    const dw = cw * zoom;
    const dh = (vpY + 12) * zoom;
    ctx2d.imageSmoothingEnabled = true;
    ctx2d.drawImage(skyPng, (cw - dw) * 0.5, (vpY + 8) - dh, dw, dh);
    if (game.isSuperAT) {
      ctx2d.fillStyle = `hsla(${(now * 0.25) % 360}, 90%, 55%, 0.18)`;
      ctx2d.fillRect(0, 0, cw, vpY + 8);
    } else if (game.state === STATE.ISSEN || game.state === STATE.ST7) {
      ctx2d.fillStyle = "rgba(220, 38, 38, 0.22)";
      ctx2d.fillRect(0, 0, cw, vpY + 8);
    }
    ctx2d.restore();
  } else {
    const skyGrad = ctx2d.createLinearGradient(0, 0, 0, vpY + 8);
    if (game.isSuperAT) {
      skyGrad.addColorStop(0, `hsl(${(now * 0.18) % 360}, 78%, 18%)`);
      skyGrad.addColorStop(1, `hsl(${(now * 0.18 + 95) % 360}, 85%, 24%)`);
    } else if (game.state === STATE.ISSEN || game.state === STATE.ST7) {
      skyGrad.addColorStop(0, "#450a0a");
      skyGrad.addColorStop(1, "#7f1d1d");
    } else if (game.timeLeft <= 10 && game.state === STATE.NORMAL) {
      skyGrad.addColorStop(0, "#1e0a3c");
      skyGrad.addColorStop(1, "#4c1d95");
    } else {
      skyGrad.addColorStop(0, "#040814");
      skyGrad.addColorStop(1, "#0c2d48");
    }
    ctx2d.fillStyle = skyGrad;
    ctx2d.fillRect(0, 0, cw, vpY + 4);

    if (game.state !== STATE.MAOU_CHARGE && game.state !== STATE.MAOU_TIMING && game.state !== STATE.MAOU_HITSTOP) {
      drawMaouCastleFallback(vpX, vpY, castleProg);
    }
  }

  // 3. 魔王城への石畳ロード＆荒野
  const groundGrad = ctx2d.createLinearGradient(0, vpY, 0, ch);
  if (game.isSuperAT) {
    groundGrad.addColorStop(0, "#210a3d");
    groundGrad.addColorStop(1, "#090412");
  } else if (game.state === STATE.ISSEN || game.state === STATE.ST7) {
    groundGrad.addColorStop(0, "#2b0909");
    groundGrad.addColorStop(1, "#0d0404");
  } else {
    groundGrad.addColorStop(0, "#17101f");
    groundGrad.addColorStop(1, "#050308");
  }
  ctx2d.fillStyle = groundGrad;
  ctx2d.fillRect(0, vpY, cw, ch - vpY);

  const gridColor = game.isSuperAT ? `hsl(${(now * 0.35) % 360}, 95%, 62%)`
    : (game.state === STATE.ISSEN || game.state === STATE.ST7) ? "#facc15"
    : (game.timeLeft <= 10 && game.state === STATE.NORMAL) ? "#c084fc"
    : "#38bdf8";

  // 石畳の帯（12分割・スクロール）
  const bandOff = (1 - game.roadOffset);
  for (let k = 0; k < 12; k++) {
    const zA = (k + bandOff) / 12;
    if (zA >= 0.999) continue;
    const zB = Math.min(1, (k + 1 + bandOff) / 12);
    const aL = project3D(-1.24, zA), aR = project3D(1.24, zA);
    const bL = project3D(-1.24, zB), bR = project3D(1.24, zB);
    const depth = aL.depth;
    let fill;
    if (game.isSuperAT) fill = `hsl(${(now * 0.35 + k * 9) % 360}, 45%, ${9 + depth * 9 + (k % 2) * 3}%)`;
    else if (game.state === STATE.ISSEN || game.state === STATE.ST7) fill = `hsl(12, 30%, ${8 + depth * 8 + (k % 2) * 3}%)`;
    else fill = `hsl(258, 13%, ${8 + depth * 9 + (k % 2) * 3.5}%)`;
    ctx2d.fillStyle = fill;
    ctx2d.beginPath();
    ctx2d.moveTo(bL.x, bL.y);
    ctx2d.lineTo(bR.x, bR.y);
    ctx2d.lineTo(aR.x, aR.y);
    ctx2d.lineTo(aL.x, aL.y);
    ctx2d.closePath();
    ctx2d.fill();
    // 石の目地（横）
    ctx2d.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx2d.lineWidth = Math.max(0.7, 1.6 * depth);
    ctx2d.beginPath();
    ctx2d.moveTo(aL.x, aL.y);
    ctx2d.lineTo(aR.x, aR.y);
    ctx2d.stroke();
    // 石の目地（縦・互い違い）
    ctx2d.strokeStyle = "rgba(0, 0, 0, 0.30)";
    ctx2d.lineWidth = Math.max(0.6, 1.2 * depth);
    [-0.62, 0.05, 0.68].forEach((lane, li) => {
      const l = lane + (k % 2 === 0 ? 0 : 0.31) * (li === 1 ? 0 : 1);
      const t1 = project3D(l, zA), t2 = project3D(l, zB);
      ctx2d.beginPath();
      ctx2d.moveTo(t2.x, t2.y);
      ctx2d.lineTo(t1.x, t1.y);
      ctx2d.stroke();
    });
    // 荒野の地肌ムラ（両脇に薄く帯ごとの濃淡）
    ctx2d.fillStyle = k % 2 === 0 ? "rgba(139, 110, 190, 0.055)" : "rgba(0, 0, 0, 0.10)";
    [[-3.4, -1.24], [1.24, 3.4]].forEach(([l1, l2]) => {
      const q1 = project3D(l1, zA), q2 = project3D(l2, zA), q3 = project3D(l2, zB), q4 = project3D(l1, zB);
      ctx2d.beginPath();
      ctx2d.moveTo(q4.x, q4.y);
      ctx2d.lineTo(q3.x, q3.y);
      ctx2d.lineTo(q2.x, q2.y);
      ctx2d.lineTo(q1.x, q1.y);
      ctx2d.closePath();
      ctx2d.fill();
    });
    // 荒野の岩・枯れ草（帯ごとの疑似乱数で配置）
    const h1 = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(k * 78.233) * 12543.21) % 1;
    const sideSign = h1 < 0.28 ? -1 : 1;
    const zM = (zA + zB) / 2;
    if (h1 < 0.56) {
      const rp = project3D(sideSign * (1.62 + h2 * 1.05), zM);
      const rs = 9 * rp.scale * (0.7 + h2 * 0.6);
      ctx2d.fillStyle = game.isSuperAT ? "#453257" : "#3d3350";
      ctx2d.beginPath();
      ctx2d.moveTo(rp.x - rs, rp.y);
      ctx2d.lineTo(rp.x - rs * 0.35, rp.y - rs * 0.75);
      ctx2d.lineTo(rp.x + rs * 0.25, rp.y - rs * 0.95);
      ctx2d.lineTo(rp.x + rs, rp.y - rs * 0.3);
      ctx2d.lineTo(rp.x + rs * 0.8, rp.y);
      ctx2d.closePath();
      ctx2d.fill();
      ctx2d.strokeStyle = "rgba(196, 172, 235, 0.4)";
      ctx2d.lineWidth = Math.max(0.7, 1.0 * rp.scale);
      ctx2d.beginPath();
      ctx2d.moveTo(rp.x - rs * 0.35, rp.y - rs * 0.75);
      ctx2d.lineTo(rp.x + rs * 0.25, rp.y - rs * 0.95);
      ctx2d.lineTo(rp.x + rs, rp.y - rs * 0.3);
      ctx2d.stroke();
    } else if (h1 < 0.82) {
      const gp = project3D(sideSign * (1.55 + h2 * 1.2), zM);
      const gs = 10.5 * gp.scale;
      ctx2d.strokeStyle = "#96793c";
      ctx2d.lineWidth = Math.max(0.7, 1.1 * gp.scale);
      [-0.5, 0, 0.5].forEach(fan => {
        ctx2d.beginPath();
        ctx2d.moveTo(gp.x, gp.y);
        ctx2d.quadraticCurveTo(gp.x + fan * gs * 0.7, gp.y - gs * 0.7, gp.x + fan * gs * 1.25, gp.y - gs * (1.05 - Math.abs(fan) * 0.3));
        ctx2d.stroke();
      });
    }
  }
  // 道の両縁（灯篭の明かり色）
  [-1.24, 1.24].forEach(lane => {
    const pBot = project3D(lane, 0);
    ctx2d.strokeStyle = game.isSuperAT ? gridColor : "rgba(214, 178, 106, 0.5)";
    ctx2d.lineWidth = 2;
    ctx2d.beginPath();
    ctx2d.moveTo(vpX, vpY);
    ctx2d.lineTo(pBot.x, ch);
    ctx2d.stroke();
  });

  // 4. 両脇の石灯篭（火袋が明滅する本格仕様）
  for (let i = 0; i < 6; i++) {
    const z = (i / 6 + (1 - game.roadOffset) / 6) % 1;
    [-1.24, 1.24].forEach(side => {
      const p = project3D(side, z);
      const u = p.scale;
      const x = p.x;
      const gy = p.y;
      const flick = 0.82 + 0.18 * Math.sin(now * 0.021 + i * 1.7 + (side > 0 ? 2.3 : 0));
      const flameCore = game.isSuperAT ? `hsl(${(now * 0.35 + i * 40) % 360}, 95%, 72%)` : "#fff3c4";
      const flameMid = game.isSuperAT ? `hsl(${(now * 0.35 + i * 40) % 360}, 95%, 58%)` : "#ffb347";

      // 炎のハロー（加算気味に大きく淡く）
      ctx2d.save();
      ctx2d.globalCompositeOperation = "screen";
      const halo = ctx2d.createRadialGradient(x, gy - 37 * u, 1, x, gy - 37 * u, 30 * u);
      halo.addColorStop(0, flameMid);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx2d.globalAlpha = 0.38 * flick;
      ctx2d.fillStyle = halo;
      ctx2d.fillRect(x - 30 * u, gy - 67 * u, 60 * u, 60 * u);
      ctx2d.restore();

      const stone = "#3d4454";
      const stoneDark = "#272c38";
      ctx2d.fillStyle = stone;
      ctx2d.strokeStyle = "rgba(148, 163, 184, 0.55)";
      ctx2d.lineWidth = Math.max(0.8, 1.1 * u);
      const part = (cx, top, wTop, wBot, hgt, fill) => {
        ctx2d.beginPath();
        ctx2d.moveTo(cx - wTop / 2, top);
        ctx2d.lineTo(cx + wTop / 2, top);
        ctx2d.lineTo(cx + wBot / 2, top + hgt);
        ctx2d.lineTo(cx - wBot / 2, top + hgt);
        ctx2d.closePath();
        ctx2d.fillStyle = fill;
        ctx2d.fill();
        ctx2d.stroke();
      };
      // 宝珠
      ctx2d.beginPath();
      ctx2d.arc(x, gy - 55 * u, 2.6 * u, 0, Math.PI * 2);
      ctx2d.fillStyle = stone;
      ctx2d.fill();
      ctx2d.stroke();
      // 笠（屋根）
      part(x, gy - 52 * u, 7 * u, 18 * u, 8 * u, stone);
      // 火袋（窓が明滅）
      ctx2d.fillStyle = stoneDark;
      ctx2d.fillRect(x - 5.5 * u, gy - 44 * u, 11 * u, 14 * u);
      ctx2d.strokeRect(x - 5.5 * u, gy - 44 * u, 11 * u, 14 * u);
      ctx2d.save();
      ctx2d.globalAlpha = 0.75 + 0.25 * flick;
      const win = ctx2d.createRadialGradient(x, gy - 37 * u, 0.5, x, gy - 37 * u, 5.4 * u);
      win.addColorStop(0, flameCore);
      win.addColorStop(1, flameMid);
      ctx2d.fillStyle = win;
      ctx2d.fillRect(x - 3.4 * u, gy - 41.5 * u, 6.8 * u, 9 * u);
      ctx2d.restore();
      // 中台
      part(x, gy - 30 * u, 15 * u, 13 * u, 4 * u, stone);
      // 竿（柱）
      ctx2d.fillStyle = stone;
      ctx2d.fillRect(x - 3.4 * u, gy - 26 * u, 6.8 * u, 18 * u);
      ctx2d.strokeRect(x - 3.4 * u, gy - 26 * u, 6.8 * u, 18 * u);
      // 基礎（台形の台石）
      part(x, gy - 8 * u, 13 * u, 17 * u, 8 * u, stoneDark);
    });
  }

  // 上位AT・特化中のサイバーオーラ（screen加算合成）
  const auraPng = (game.isSuperAT || game.state === STATE.ISSEN || game.state === STATE.ST7)
    ? getAssetImage("bg_god_aura")
    : null;
  if (auraPng) {
    ctx2d.save();
    ctx2d.globalCompositeOperation = "screen";
    ctx2d.globalAlpha = game.isSuperAT ? 0.44 : 0.28;
    const pulse = 1.0 + Math.sin(now * 0.014) * 0.06;
    const aw = cw * pulse;
    const ah = ch * pulse;
    ctx2d.drawImage(auraPng, (cw - aw) * 0.5, (ch - ah) * 0.5, aw, ah);
    ctx2d.restore();
  }

  if (speedMult >= 1.6) {
    ctx2d.save();
    ctx2d.strokeStyle = gridColor;
    ctx2d.globalAlpha = speedMult >= 3.0 ? 0.34 : 0.20;
    ctx2d.lineWidth = speedMult >= 3.0 ? 2.4 : 1.5;
    const lines = speedMult >= 3.0 ? 18 : 12;
    for (let i = 0; i < lines; i++) {
      const a = (i / lines) * Math.PI * 2 + now * 0.0022;
      ctx2d.beginPath();
      ctx2d.moveTo(vpX + Math.cos(a) * 52, vpY + Math.sin(a) * 38);
      ctx2d.lineTo(vpX + Math.cos(a) * cw, vpY + Math.sin(a) * ch);
      ctx2d.stroke();
    }
    ctx2d.restore();
  }

  // 5. 敵行列 または 巨大魔王降臨
  if (game.state === STATE.MAOU_CHARGE || game.state === STATE.MAOU_TIMING || game.state === STATE.MAOU_HITSTOP) {
    const mx = cw * 0.5;
    const my = ch * 0.44 + Math.sin(now * 0.008) * 4;
    const zScale = 0.45 + game.maouZoom * 0.95;
    const maouPng = game.state === STATE.MAOU_CHARGE
      ? (getAssetImage("boss_maou_charge") || getAssetImage("boss_maou_idle"))
      : getAssetImage("boss_maou_idle");
    const maouSrc = maouPng || SPRITE_MAOU;
    const srcW = maouPng ? maouPng.naturalWidth : SPRITE_MAOU.width;
    const srcH = maouPng ? maouPng.naturalHeight : SPRITE_MAOU.height;
    const drawBase = maouPng ? 158 : SPRITE_MAOU.width;
    const mw = drawBase * zScale;
    const mh = drawBase * zScale;
    ctx2d.imageSmoothingEnabled = Boolean(maouPng);

    if (game.maouSplit > 0) {
      const off = (1.0 - game.maouSplit) * 75 + 14;
      ctx2d.save();
      ctx2d.globalAlpha = Math.max(0, game.maouSplit);
      ctx2d.drawImage(maouSrc, 0, 0, srcW / 2, srcH, mx - mw / 2 - off, my - mh / 2, mw / 2, mh);
      ctx2d.drawImage(maouSrc, srcW / 2, 0, srcW / 2, srcH, mx + off, my - mh / 2, mw / 2, mh);
      ctx2d.restore();
      game.maouSplit = Math.max(0, game.maouSplit - dt * 1.35);
    } else {
      ctx2d.save();
      ctx2d.globalAlpha = 0.32 + Math.sin(now * 0.015) * 0.14;
      ctx2d.fillStyle = "#9333ea";
      ctx2d.beginPath();
      ctx2d.arc(mx, my, mw * 0.54, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.restore();
      ctx2d.drawImage(maouSrc, mx - mw / 2, my - mh / 2, mw, mh);
    }

    if (game.state === STATE.MAOU_TIMING) {
      const targetR = 28;
      const curR = Math.max(8, 120 * (1 - game.ringProgress * 0.85));
      ctx2d.strokeStyle = "rgba(255,255,255,0.55)";
      ctx2d.lineWidth = 3;
      ctx2d.beginPath();
      ctx2d.arc(mx, my, targetR, 0, Math.PI * 2);
      ctx2d.stroke();

      const near = Math.abs(game.ringProgress - 0.90) <= 0.09;
      ctx2d.strokeStyle = near ? "#facc15" : "#fb7185";
      ctx2d.lineWidth = near ? 6 : 4;
      ctx2d.beginPath();
      ctx2d.arc(mx, my, curR, 0, Math.PI * 2);
      ctx2d.stroke();
    }
  } else if (game.state !== STATE.STANDBY) {
    const sorted = [...game.enemies].sort((a, b) => b.z - a.z);
    sorted.forEach(en => {
      const p = project3D(en.lane, en.z);
      const sp = getEnemyDrawSource(en.key);
      const isPng = Boolean(sp.naturalWidth);
      const baseW = isPng ? sp.naturalWidth : sp.width;
      const baseH = isPng ? sp.naturalHeight : sp.height;
      const norm = isPng ? 0.64 : 1.0;
      const w = baseW * norm * p.scale;
      const h = baseH * norm * p.scale;
      ctx2d.fillStyle = "rgba(0,0,0,0.45)";
      ctx2d.beginPath();
      ctx2d.ellipse(p.x, p.y, w * 0.36, h * 0.1, 0, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.imageSmoothingEnabled = isPng;
      ctx2d.drawImage(sp, p.x - w / 2, p.y - h, w, h);
    });
  }

  // 6. 左右真っ二つ吹き飛び敵
  for (let i = game.splitEnemies.length - 1; i >= 0; i--) {
    const s = game.splitEnemies[i];
    s.life -= dt * 3.6;
    if (s.life <= 0) { game.splitEnemies.splice(i, 1); continue; }
    const prog = 1 - s.life;
    const offX = prog * 98 + 8;
    const offY = prog * 30;
    const w = s.srcW * s.scale * (1 + prog * 0.35);
    const h = s.srcH * s.scale * (1 + prog * 0.35);
    ctx2d.save();
    ctx2d.globalAlpha = s.life;
    ctx2d.imageSmoothingEnabled = Boolean(s.isPng);
    ctx2d.drawImage(s.sprite, 0, 0, s.srcW / 2, s.srcH, s.x - w / 2 - offX, s.y - h / 2 + offY, w / 2, h);
    ctx2d.drawImage(s.sprite, s.srcW / 2, 0, s.srcW / 2, s.srcH, s.x + offX, s.y - h / 2 + offY, w / 2, h);
    ctx2d.restore();
  }

  // 7. 奥へ向かう三日月アーク斬撃
  for (let i = game.arcs.length - 1; i >= 0; i--) {
    const a = game.arcs[i];
    a.life -= dt * 5.2;
    if (a.life <= 0) { game.arcs.splice(i, 1); continue; }
    const prog = 1 - a.life;
    const ay = ch * (0.74 - prog * 0.28);
    const rx = cw * (0.18 + a.tier * 0.05) * (1 - prog * 0.24);
    ctx2d.save();
    ctx2d.globalAlpha = a.life;
    ctx2d.strokeStyle = a.color;
    ctx2d.lineWidth = (4 + a.tier * 3) * a.life;
    ctx2d.shadowColor = a.color;
    ctx2d.shadowBlur = 12;
    ctx2d.beginPath();
    ctx2d.arc(cw * 0.5, ay + 22, rx, Math.PI * 1.14, Math.PI * 1.86);
    ctx2d.stroke();
    ctx2d.restore();
  }

  // 8. 背面ダッシュ勇者＆武器ブンブン振り
  drawBackHeroAndWeapon(now, speedMult);

  // 9. パーティクル
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= dt * 2.6;
    if (p.life <= 0) { game.particles.splice(i, 1); continue; }
    ctx2d.globalAlpha = p.life;
    ctx2d.fillStyle = p.color;
    ctx2d.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx2d.globalAlpha = 1;

  // 10. JUST 銀河消滅演出オーバーレイ
  drawGalaxyAnnihilation(now, dt);

  // 11. 頭上 LEVEL UP!! ポップアップ
  for (let i = game.lvPopups.length - 1; i >= 0; i--) {
    const lp = game.lvPopups[i];
    lp.y -= dt * 46;
    lp.life -= dt * 1.9;
    if (lp.life <= 0) { game.lvPopups.splice(i, 1); continue; }
    ctx2d.save();
    ctx2d.globalAlpha = lp.life;
    ctx2d.font = "900 16px 'M PLUS 1p', sans-serif";
    ctx2d.textAlign = "center";
    ctx2d.lineWidth = 3.5;
    ctx2d.strokeStyle = "#000000";
    ctx2d.strokeText(lp.text, lp.x, lp.y);
    ctx2d.fillStyle = lp.isRainbow ? `hsl(${(now * 0.5) % 360}, 100%, 68%)` : "#fde047";
    ctx2d.fillText(lp.text, lp.x, lp.y);
    ctx2d.restore();
  }

  // 12. 綺麗なダメージインフレ数値ポップアップ（色・サイズ・輝きのみ進化）
  for (let i = game.dmgPopups.length - 1; i >= 0; i--) {
    const dp = game.dmgPopups[i];
    dp.y -= dt * 36;
    dp.life -= dt * 1.5;
    if (dp.life <= 0) { game.dmgPopups.splice(i, 1); continue; }
    ctx2d.save();
    ctx2d.globalAlpha = dp.life;
    const sz = dp.tier === "rainbow" ? 30 : dp.tier === "gold" ? 26 : dp.tier === "red" ? 22 : dp.tier === "yellow" ? 19 : 16;
    ctx2d.font = `900 ${sz}px 'M PLUS 1p', sans-serif`;
    ctx2d.textAlign = "center";
    ctx2d.lineWidth = 4;
    ctx2d.strokeStyle = "#000000";
    if (dp.tier === "rainbow" || dp.tier === "gold") {
      ctx2d.shadowColor = dp.tier === "rainbow" ? "#e879f9" : "#facc15";
      ctx2d.shadowBlur = 10;
    }
    ctx2d.strokeText(dp.text, dp.x, dp.y);
    ctx2d.fillStyle = dp.tier === "rainbow" ? `hsl(${(now * 0.5) % 360}, 100%, 66%)` :
      dp.tier === "gold" ? "#fde047" :
      dp.tier === "red" ? "#fb7185" :
      dp.tier === "yellow" ? "#fef08a" : "#ffffff";
    ctx2d.fillText(dp.text, dp.x, dp.y);
    ctx2d.restore();
  }

  // 13. 桁ブレイク演出（画面端フラッシュ＋バナー）
  if (game.digitFlash > 0) {
    const a = game.digitFlash;
    ctx2d.save();
    ctx2d.globalAlpha = Math.min(1, a * 1.7);
    ctx2d.lineWidth = 10;
    ctx2d.strokeStyle = "#facc15";
    ctx2d.shadowColor = "#f59e0b";
    ctx2d.shadowBlur = 24;
    ctx2d.strokeRect(5, 5, cw - 10, ch - 10);
    ctx2d.translate(cw * 0.5, ch * 0.3);
    const sc = 1.25 - a * 0.45;
    ctx2d.scale(sc, sc);
    ctx2d.font = "900 32px 'M PLUS 1p', sans-serif";
    ctx2d.textAlign = "center";
    ctx2d.lineWidth = 7;
    ctx2d.strokeStyle = "#000000";
    ctx2d.shadowBlur = 0;
    ctx2d.strokeText(game.digitText, 0, 0);
    ctx2d.fillStyle = "#fde047";
    ctx2d.fillText(game.digitText, 0, 0);
    ctx2d.restore();
  }

  ctx2d.restore();
}
