// =========================================================================
// 3×3コマ本格スロットリール制御・実機風出目テーブル・有効5ライン発光制御
// （通常時は有効5ライン完全非表示 opacity: 0、成立時のみネオン発光）
// =========================================================================

import { REEL_SVGS } from "./sprites.js?v=8";
import { getAssetImage, SYMBOL_TO_ASSET_KEY } from "./assets.js?v=8";

let reelWindowFlash = null;
let reelRoleText = null;
let reelCols = [];
let reelGridEls = [];
let paylineEls = {};

const LINE_COORDS = {
  top: [[0, 0], [1, 0], [2, 0]],
  mid: [[0, 1], [1, 1], [2, 1]],
  bot: [[0, 2], [1, 2], [2, 2]],
  diagDown: [[0, 0], [1, 1], [2, 2]],
  diagUp: [[0, 2], [1, 1], [2, 0]]
};

export function initReel() {
  reelWindowFlash = document.getElementById("reel-window-flash");
  reelRoleText = document.getElementById("reel-role-text");
  reelCols = [0, 1, 2].map(c => document.getElementById(`reel-col-${c}`));
  reelGridEls = [0, 1, 2].map(c => [0, 1, 2].map(r => document.getElementById(`reel-${c}-${r}`)));
  paylineEls = {
    top: document.getElementById("line-top"),
    mid: document.getElementById("line-mid"),
    bot: document.getElementById("line-bot"),
    diagDown: document.getElementById("line-diag-down"),
    diagUp: document.getElementById("line-diag-up")
  };
}

export function clearPaylines() {
  Object.values(paylineEls).forEach(el => el && el.classList.remove("active"));
  if (reelWindowFlash) reelWindowFlash.classList.remove("active");
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 3; r++) {
      if (reelGridEls[c] && reelGridEls[c][r]) {
        reelGridEls[c][r].classList.remove("hit-pop");
      }
    }
  }
}

function highlightLine(lineKey, color) {
  const el = paylineEls[lineKey];
  if (!el) return;
  el.setAttribute("stroke", color === "rainbow" ? "url(#pl-rainbow)" : color);
  el.classList.add("active");
  (LINE_COORDS[lineKey] || []).forEach(([c, r]) => {
    if (reelGridEls[c] && reelGridEls[c][r]) {
      reelGridEls[c][r].classList.add("hit-pop");
    }
  });
  setTimeout(() => el.classList.remove("active"), 220);
}

function makeNonAlignedGrid() {
  const base = [
    ["BL", "RP", "WM"],
    ["RP", "BAR", "BL"],
    ["WM", "BL", "RP"]
  ];
  const s = Math.floor(Math.random() * 3);
  return base.map((col, c) => {
    const o = (s + c) % 3;
    return [col[o], col[(o + 1) % 3], col[(o + 2) % 3]];
  });
}

function renderSymbolCell(cellEl, symCode) {
  const assetKey = SYMBOL_TO_ASSET_KEY[symCode];
  const pngImg = assetKey ? getAssetImage(assetKey) : null;
  if (pngImg) {
    cellEl.innerHTML = `<img src="${pngImg.src}" alt="${symCode}" />`;
  } else {
    cellEl.innerHTML = REEL_SVGS[symCode] || REEL_SVGS.BL;
  }
}

// リール下の役名テキストは「イベント役だけ・最低0.7秒保持」で更新する。
// 通常図柄（RP/HAZURE）の定型文で上書きすると高速時に流れて読めないため。
const LABEL_MINOR = new Set(["RP", "HAZURE"]);
let labelHoldUntil = 0;
let labelTimer = null;
let pendingLabel = null;
function applyRoleLabel(text, cls) {
  if (!reelRoleText) return;
  reelRoleText.textContent = text;
  reelRoleText.className = `${cls} tracking-wider truncate`;
  labelHoldUntil = performance.now() + 700;
}

export function setReelGrid(roleType, roleLabel, colorCls = "text-cyan-300") {
  if (reelRoleText && !LABEL_MINOR.has(roleType)) {
    const now = performance.now();
    if (now >= labelHoldUntil) {
      pendingLabel = null;
      applyRoleLabel(roleLabel, colorCls);
    } else {
      pendingLabel = [roleLabel, colorCls];
      if (!labelTimer) {
        labelTimer = setTimeout(() => {
          labelTimer = null;
          if (pendingLabel) {
            const [t, c] = pendingLabel;
            pendingLabel = null;
            applyRoleLabel(t, c);
          }
        }, labelHoldUntil - now);
      }
    }
  }
  clearPaylines();

  const g = makeNonAlignedGrid();
  const allLines = ["top", "mid", "bot", "diagDown", "diagUp"];
  let activeLine = null;
  let lineColor = "#facc15";
  let flashAll = false;

  const placeLine = (lk, sym) => {
    LINE_COORDS[lk].forEach(([c, r]) => { g[c][r] = sym; });
    activeLine = lk;
  };

  if (roleType === "BL" || roleType === "RP") {
    const lk = allLines[Math.floor(Math.random() * allLines.length)];
    placeLine(lk, roleType);
    lineColor = roleType === "BL" ? "#facc15" : "#38bdf8";
  } else if (roleType === "WEAK_CHERRY") {
    // 角チェリー（弱）：左角＋右中段の2個置き＋斜めラインで「役」として読ませる
    const r = Math.random() < 0.5 ? 0 : 2;
    g[0][r] = "CH";
    g[2][1] = "CH";
    reelGridEls[0][r].classList.add("hit-pop");
    reelGridEls[2][1].classList.add("hit-pop");
    activeLine = r === 0 ? "diagDown" : "diagUp";
    lineColor = "#4ade80";
  } else if (roleType === "STRONG_CHERRY") {
    // 角チェリー＋右中段7/BAR（強）
    const r = Math.random() < 0.5 ? 0 : 2;
    g[0][r] = "CH";
    g[2][1] = Math.random() < 0.5 ? "R7" : "BAR";
    reelGridEls[0][r].classList.add("hit-pop");
    reelGridEls[2][1].classList.add("hit-pop");
    activeLine = r === 0 ? "diagDown" : "diagUp";
    lineColor = "#fb7185";
  } else if (roleType === "WM") {
    // スイカ揃い
    const lk = ["top", "diagDown", "diagUp"][Math.floor(Math.random() * 3)];
    placeLine(lk, "WM");
    lineColor = "#4ade80";
  } else if (roleType === "CHANCE") {
    // 小V型チャンス目＋窓フラッシュ
    g[0][0] = "WM";
    g[1][1] = "WM";
    g[2][0] = "WM";
    g[2][2] = "BAR";
    flashAll = true;
  } else if (roleType === "MID_CHERRY") {
    // 左中段チェリー（確定役）
    g[0][1] = "CH";
    g[1][1] = "R7";
    g[2][1] = "R7";
    activeLine = "mid";
    lineColor = "rainbow";
  } else if (roleType === "R7") {
    // 赤7水平揃い
    placeLine("mid", "R7");
    lineColor = "#ff2a55";
  } else if (roleType === "RB7") {
    // 虹7斜め揃い
    placeLine("diagUp", "RB7");
    lineColor = "rainbow";
  } else if (roleType === "GOD") {
    // GOD中段揃い
    placeLine("mid", "GOD");
    lineColor = "#facc15";
  }

  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 3; r++) {
      renderSymbolCell(reelGridEls[c][r], g[c][r]);
    }
  }
  if (activeLine) highlightLine(activeLine, lineColor);
  if (flashAll && reelWindowFlash) {
    reelWindowFlash.classList.add("active");
    setTimeout(() => reelWindowFlash.classList.remove("active"), 230);
  }
}

// 違和感演出③：1リール逆回転
export function triggerReelReverseSpin() {
  const col = reelCols[Math.floor(Math.random() * 3)];
  if (!col) return;
  col.classList.remove("reverse-spin");
  void col.offsetWidth;
  col.classList.add("reverse-spin");
}
