// =========================================================================
// UI制御：HUD・告知ランプ・カットイン・台選び・リザルト・スランプグラフ・Xシェア・実績カスタム・ランキング
// =========================================================================

import {
  STATE,
  MACHINES,
  ACHIEVEMENTS,
  CUSTOM_LAMP,
  CUSTOM_SE,
  CUSTOM_CUTIN
} from "./config.js?v=8";
import {
  game,
  runtime,
  saveData,
  persistSave,
  resetSave,
  formatJPNumber,
  getDamageTitle,
  multLog10,
  infinityRankOf,
  formatBeyondInfinity
} from "./state.js?v=8";
import { sound } from "./sound.js?v=9";
import { getAssetImage } from "./assets.js?v=8";
import {
  fetchTopScores,
  getPlayerName,
  setPlayerName
} from "./ranking.js?v=8";

// DOM参照キャッシュ
export const dom = {};

let lampTimer = null;
const toastQueue = [];
let toastBusy = false;
let activeRankingFilter = "all";

export function initDOM() {
  dom.lampLeft = document.getElementById("lamp-left");
  dom.lampRight = document.getElementById("lamp-right");
  dom.stateBadge = document.getElementById("state-badge");
  dom.headerLvBadge = document.getElementById("header-lv-badge");
  dom.timerDisplay = document.getElementById("timer-display");
  dom.multDisplay = document.getElementById("mult-display");
  dom.lvDisplay = document.getElementById("lv-display");
  dom.machineHudBadge = document.getElementById("machine-hud-badge");

  dom.st7Hud = document.getElementById("st7-hud");
  dom.st7RateText = document.getElementById("st7-rate-text");
  dom.st7ComboText = document.getElementById("st7-combo-text");
  dom.issenHud = document.getElementById("issen-hud");
  dom.issenComboText = document.getElementById("issen-combo-text");
  dom.cutinBand = document.getElementById("cutin-band");
  dom.cutinText = document.getElementById("cutin-text");
  dom.choiceOverlay = document.getElementById("choice-overlay");
  dom.choiceBtns = Array.from(document.querySelectorAll(".choice-btn"));
  dom.maouPrompt = document.getElementById("maou-prompt");
  dom.blackoutOverlay = document.getElementById("blackout-overlay");
  dom.blackoutLine = document.getElementById("blackout-line");
  dom.blackoutText = document.getElementById("blackout-text");
  dom.blackoutSub = document.getElementById("blackout-sub");

  dom.titleOverlay = document.getElementById("title-overlay");
  dom.machinePicker = document.getElementById("machine-picker");
  dom.machinePrev = document.getElementById("machine-prev");
  dom.machineNext = document.getElementById("machine-next");
  dom.machineTag = document.getElementById("machine-tag");
  dom.machineName = document.getElementById("machine-name");
  dom.machineDesc = document.getElementById("machine-desc");
  dom.machineDots = document.getElementById("machine-dots");
  dom.startSeatBtn = document.getElementById("start-seat-btn");

  dom.resultOverlay = document.getElementById("result-overlay");
  dom.resTitle = document.getElementById("res-title");
  dom.resQuote = document.getElementById("res-quote");
  dom.resTrophy = document.getElementById("res-trophy");
  dom.resNewRecord = document.getElementById("res-new-record");
  dom.resDamage = document.getElementById("res-damage");
  dom.resGames = document.getElementById("res-games");
  dom.resIssen = document.getElementById("res-issen");
  dom.resSuper = document.getElementById("res-super");
  dom.resJudge = document.getElementById("res-judge");
  dom.slumpCanvas = document.getElementById("slump-canvas");
  dom.retryBtn = document.getElementById("retry-btn");
  dom.resRankBtn = document.getElementById("res-rank-btn");
  dom.shareBtn = document.getElementById("share-btn");

  dom.comboText = document.getElementById("combo-text");
  dom.pushBtn = document.getElementById("push-btn");
  dom.pushLabel = document.getElementById("push-label");
  dom.pushSub = document.getElementById("push-sub");
  dom.vibToggle = document.getElementById("vib-toggle");
  dom.muteToggle = document.getElementById("mute-toggle");
  dom.modalOpenBtn = document.getElementById("modal-open-btn");
  dom.unreadDot = document.getElementById("unread-dot");
  dom.backSeatBtn = document.getElementById("back-seat-btn");

  dom.customModal = document.getElementById("custom-modal");
  dom.modalCloseBtn = document.getElementById("modal-close-btn");
  dom.modalTabs = Array.from(document.querySelectorAll(".modal-tab"));
  dom.tabAch = document.getElementById("tab-ach");
  dom.tabRanking = document.getElementById("tab-ranking");
  dom.tabCustom = document.getElementById("tab-custom");
  dom.tabStats = document.getElementById("tab-stats");
  dom.playerNameInput = document.getElementById("player-name-input");
  dom.rankingModeBadge = document.getElementById("ranking-mode-badge");
  dom.rankFilterBtns = Array.from(document.querySelectorAll(".rank-filter-btn"));
  dom.rankingList = document.getElementById("ranking-list");
  dom.customLampList = document.getElementById("custom-lamp-list");
  dom.customSeList = document.getElementById("custom-se-list");
  dom.customCutinList = document.getElementById("custom-cutin-list");
  dom.testLampBtn = document.getElementById("test-lamp-btn");
  dom.testSeBtn = document.getElementById("test-se-btn");
  dom.statsGrid = document.getElementById("stats-grid");
  dom.resetDataBtn = document.getElementById("reset-data-btn");
  dom.achToast = document.getElementById("ach-toast");
  dom.achToastTitle = document.getElementById("ach-toast-title");
}

export function applyTitleKeyVisual() {
  const kv = getAssetImage("kv_title");
  if (kv && dom.titleOverlay) {
    dom.titleOverlay.classList.add("has-kv-bg");
    dom.titleOverlay.style.backgroundImage = `linear-gradient(180deg, rgba(9,9,11,0.78), rgba(0,0,0,0.72), rgba(9,9,11,0.88)), url("${kv.src}")`;
  }
}

export function flashLamps(duration = 460, forceRainbow = false) {
  const mode = forceRainbow ? "rainbow" : saveData.custom.lamp;
  const cls = mode === "rainbow" ? "glow-rainbow" : mode === "green" ? "glow-green" : mode === "gold" ? "glow-gold" : "glow-red";
  dom.lampLeft.className = `lamp ${cls}`;
  dom.lampRight.className = `lamp ${cls}`;
  if (lampTimer) clearTimeout(lampTimer);
  lampTimer = setTimeout(() => {
    dom.lampLeft.className = "lamp";
    dom.lampRight.className = "lamp";
  }, duration);
}

export function getCutinText(key) {
  const st = saveData.custom.cutin;
  const map = {
    issen: { std: "斬撃0G連!! 一閃RUSH突入!!", noujiru: "脳汁ドバドバ!! 倍々一閃!!", limit: "限界突破!! 0G連オーバーロード!!" },
    st7: { std: "神祝福!! 7揃いST突入!!", noujiru: "7が止まらねぇ!! 火力爆上げ!!", limit: "限界突破!! 神域7揃いST!!" },
    choiceWin: { std: "3択正解!! 攻撃力×100倍!!", noujiru: "エスパー覚醒!! ×100倍!!", limit: "完全的中!! 火力100倍リミットブレイク!!" }
  };
  return (map[key] && map[key][st]) || map[key].std;
}

export function showCutin(text, color = "red") {
  dom.cutinText.textContent = text;
  dom.cutinBand.className = "absolute left-0 right-0 top-1/2 py-2 px-3 text-center z-30 pointer-events-none border-y-2 border-white/85 shadow-[0_0_26px_rgba(0,0,0,0.92)] cutin-anim";
  if (color === "rainbow") {
    dom.cutinBand.style.background = "linear-gradient(90deg, rgba(255,42,85,0.94), rgba(250,204,21,0.94), rgba(52,211,153,0.94), rgba(56,189,248,0.94), rgba(192,132,252,0.94))";
  } else if (color === "gold") {
    dom.cutinBand.style.background = "linear-gradient(90deg, rgba(161,98,7,0.95), rgba(234,179,8,0.95), rgba(161,98,7,0.95))";
  } else {
    dom.cutinBand.style.background = "linear-gradient(90deg, rgba(159,18,57,0.95), rgba(225,29,72,0.95), rgba(159,18,57,0.95))";
  }
  void dom.cutinBand.offsetWidth;
}

export function setPushMode(mode, label, sub, hot = false) {
  dom.pushBtn.className = "push-btn w-[118px] h-[82px] flex flex-col items-center justify-center text-white shrink-0";
  if (mode === "red") dom.pushBtn.classList.add("mode-red");
  if (mode === "gold") dom.pushBtn.classList.add("mode-gold");
  if (mode === "rainbow") dom.pushBtn.classList.add("mode-rainbow");
  if (hot) dom.pushBtn.classList.add("hot-bounce");
  dom.pushLabel.textContent = label;
  dom.pushSub.textContent = sub;
}

export function flashPushAnomalyLabel() {
  const prev = dom.pushLabel.textContent;
  const word = Math.random() < 0.5 ? "GOD" : "脳汁";
  dom.pushLabel.textContent = word;
  setTimeout(() => {
    if (dom.pushLabel.textContent === word) dom.pushLabel.textContent = prev;
  }, 350);
}

export function updateUnreadDot() {
  dom.unreadDot.classList.toggle("hidden", !saveData.unread);
}

function processToastQueue() {
  if (toastBusy || toastQueue.length === 0) return;
  toastBusy = true;
  const name = toastQueue.shift();
  dom.achToastTitle.textContent = name;
  dom.achToast.classList.remove("hidden", "toast-anim");
  void dom.achToast.offsetWidth;
  dom.achToast.classList.add("toast-anim");
  sound.playFanfare();
  setTimeout(() => {
    dom.achToast.classList.add("hidden");
    toastBusy = false;
    processToastQueue();
  }, 2450);
}

export function unlockAchievement(id) {
  if (saveData.unlocked.includes(id)) return;
  const def = ACHIEVEMENTS.find(a => a.id === id);
  if (!def) return;
  saveData.unlocked.push(id);
  saveData.unread = true;
  persistSave();
  updateUnreadDot();
  toastQueue.push(def.name);
  processToastQueue();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function renderRankingList() {
  if (!dom.rankingList) return;
  dom.rankingList.innerHTML = `<div class="p-3 text-center text-zinc-400 text-[11px] font-bold">読み込み中...</div>`;
  const { mode, items } = await fetchTopScores(activeRankingFilter, 10);

  if (dom.rankingModeBadge) {
    dom.rankingModeBadge.textContent = mode === "online" ? "ONLINE" : "LOCAL";
    dom.rankingModeBadge.className = mode === "online"
      ? "px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-950 text-emerald-300 border border-emerald-400/60 shrink-0"
      : "px-2 py-0.5 rounded-full text-[9px] font-black bg-zinc-800 text-cyan-300 border border-cyan-500/50 shrink-0";
  }

  if (!items.length) {
    dom.rankingList.innerHTML = `<div class="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 text-center text-zinc-400 text-[11px] font-bold">まだ記録がありません。<br>魔王をワンパンすると自動登録されます！</div>`;
    return;
  }

  dom.rankingList.innerHTML = items.map((item, idx) => {
    const rank = idx + 1;
    const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
    const borderCls = rank === 1 ? "border-amber-400/80 bg-amber-950/30" : rank === 2 ? "border-zinc-400/60 bg-zinc-900/90" : rank === 3 ? "border-orange-500/60 bg-orange-950/20" : "border-zinc-800 bg-zinc-900/75";
    return `<div class="p-2 rounded-xl border ${borderCls} flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-6 text-center text-xs font-black text-amber-300 shrink-0">${medal}</span>
        <div class="min-w-0">
          <div class="text-[11px] font-black text-white truncate">${escapeHtml(item.playerName)} <span class="text-[9px] text-zinc-400 font-bold">(${escapeHtml(item.machineName)})</span></div>
          <div class="text-[9px] text-zinc-400 truncate">${escapeHtml(item.title)}</div>
        </div>
      </div>
      <div class="text-right shrink-0">
        <div class="text-xs font-black ${rank === 1 ? "text-rainbow" : "text-amber-300"}">${escapeHtml(item.displayDamage)}</div>
        <div class="text-[9px] text-zinc-500">${item.games || 0}G / 上位${item.superLoops || 0}</div>
      </div>
    </div>`;
  }).join("");
}

export function switchModalTab(tabKey) {
  dom.modalTabs.forEach(t => {
    const active = t.dataset.tab === tabKey;
    t.className = active
      ? "modal-tab py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-black"
      : "modal-tab py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-[11px] font-black";
  });
  dom.tabAch.classList.toggle("hidden", tabKey !== "ach");
  dom.tabRanking.classList.toggle("hidden", tabKey !== "ranking");
  dom.tabCustom.classList.toggle("hidden", tabKey !== "custom");
  dom.tabStats.classList.toggle("hidden", tabKey !== "stats");

  if (tabKey === "ranking") {
    if (dom.playerNameInput) dom.playerNameInput.value = getPlayerName();
    renderRankingList();
  }
}

export function openModal(defaultTab = "ach") {
  sound.init();
  saveData.unread = false;
  persistSave();
  updateUnreadDot();
  runtime.resetConfirm = false;
  dom.resetDataBtn.textContent = "データを初期化する";
  renderModal();
  switchModalTab(defaultTab);
  dom.customModal.classList.remove("hidden");
}

export function renderModal() {
  const count = saveData.unlocked.length;
  dom.tabAch.innerHTML = ACHIEVEMENTS.map(a => {
    const ok = saveData.unlocked.includes(a.id);
    return `<div class="p-2 rounded-xl border ${ok ? "bg-amber-950/40 border-amber-500/70" : "bg-zinc-900/80 border-zinc-800 opacity-60"} flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-xs font-black ${ok ? "text-amber-300" : "text-zinc-400"}">${ok ? "🏆" : "🔒"} ${a.name}</div>
        <div class="text-[10px] text-zinc-400">${a.desc}</div>
      </div>
      <span class="text-[10px] font-black shrink-0 ${ok ? "text-emerald-400" : "text-zinc-600"}">${ok ? "達成" : "未達成"}</span>
    </div>`;
  }).join("");

  dom.customLampList.innerHTML = CUSTOM_LAMP.map(item => {
    const unlocked = count >= item.req;
    const active = saveData.custom.lamp === item.id;
    return `<button data-c-lamp="${item.id}" ${unlocked ? "" : "disabled"} class="py-1.5 px-2 rounded-lg border text-center font-bold ${active ? "bg-amber-900/70 border-amber-400 text-white" : unlocked ? "bg-zinc-800 border-zinc-700 text-zinc-200" : "bg-zinc-950 border-zinc-800 text-zinc-600"}">
      <div class="text-[11px]">${item.name}</div>
      <div class="text-[9px]">${unlocked ? (active ? "使用中" : "解放済") : `実績${item.req}個`}</div>
    </button>`;
  }).join("");

  dom.customSeList.innerHTML = CUSTOM_SE.map(item => {
    const unlocked = count >= item.req;
    const active = saveData.custom.se === item.id;
    return `<button data-c-se="${item.id}" ${unlocked ? "" : "disabled"} class="py-1.5 px-2.5 rounded-lg border text-left flex justify-between items-center font-bold ${active ? "bg-cyan-900/70 border-cyan-400 text-white" : unlocked ? "bg-zinc-800 border-zinc-700 text-zinc-200" : "bg-zinc-950 border-zinc-800 text-zinc-600"}">
      <span>${item.name}</span>
      <span class="text-[10px]">${unlocked ? (active ? "選択中" : "選択") : `実績${item.req}個`}</span>
    </button>`;
  }).join("");

  dom.customCutinList.innerHTML = CUSTOM_CUTIN.map(item => {
    const unlocked = count >= item.req;
    const active = saveData.custom.cutin === item.id;
    return `<button data-c-cutin="${item.id}" ${unlocked ? "" : "disabled"} class="py-1.5 px-2.5 rounded-lg border text-left flex justify-between items-center font-bold ${active ? "bg-fuchsia-900/70 border-fuchsia-400 text-white" : unlocked ? "bg-zinc-800 border-zinc-700 text-zinc-200" : "bg-zinc-950 border-zinc-800 text-zinc-600"}">
      <span>${item.name}</span>
      <span class="text-[10px]">${unlocked ? (active ? "選択中" : "選択") : `実績${item.req}個`}</span>
    </button>`;
  }).join("");

  const s = saveData.stats;
  dom.statsGrid.innerHTML = `
    <div class="flex justify-between"><span class="text-zinc-400">総プレイ回数</span><span class="text-white">${s.plays}回</span></div>
    <div class="flex justify-between"><span class="text-zinc-400">自己ベストダメージ</span><span class="text-rainbow">${s.bestLog10 && infinityRankOf(s.bestLog10) > 0 ? formatBeyondInfinity(s.bestLog10) : formatJPNumber(s.bestDmg)}</span></div>
    <div class="flex justify-between"><span class="text-zinc-400">最高到達称号</span><span class="text-amber-300">${s.bestTitle}</span></div>
    <div class="flex justify-between"><span class="text-zinc-400">最大一閃連数</span><span class="text-rose-300">${s.maxIssen}連</span></div>
    <div class="flex justify-between"><span class="text-zinc-400">上位AT最大ループ</span><span class="text-fuchsia-300">${s.maxSuper}ループ</span></div>
    <div class="flex justify-between"><span class="text-zinc-400">総GODフリーズ</span><span class="text-amber-200">${s.godCount}回</span></div>
    <div class="flex justify-between"><span class="text-zinc-400">実績解除数</span><span class="text-cyan-300">${count} / ${ACHIEVEMENTS.length}</span></div>
  `;

  dom.customLampList.querySelectorAll("[data-c-lamp]").forEach(btn => {
    btn.onclick = () => {
      saveData.custom.lamp = btn.dataset.cLamp;
      persistSave();
      flashLamps(520);
      renderModal();
    };
  });
  dom.customSeList.querySelectorAll("[data-c-se]").forEach(btn => {
    btn.onclick = () => {
      saveData.custom.se = btn.dataset.cSe;
      persistSave();
      sound.init();
      sound.playKyuin(1);
      renderModal();
    };
  });
  dom.customCutinList.querySelectorAll("[data-c-cutin]").forEach(btn => {
    btn.onclick = () => {
      saveData.custom.cutin = btn.dataset.cCutin;
      persistSave();
      renderModal();
    };
  });
}

export function renderMachinePicker() {
  const m = MACHINES[runtime.selectedMachineIdx];
  dom.machineTag.textContent = m.tag;
  dom.machineTag.className = `px-1.5 py-0.5 rounded text-[9px] font-black ${m.tagCls}`;
  dom.machineName.textContent = m.name;
  dom.machineDesc.textContent = m.desc;
  dom.machineHudBadge.textContent = m.name;
  dom.machineDots.innerHTML = MACHINES.map((_, i) =>
    `<span class="w-2 h-2 rounded-full ${i === runtime.selectedMachineIdx ? "bg-cyan-400" : "bg-zinc-600"}"></span>`
  ).join("");
}

export function updateHUD() {
  const lvStr = `Lv.${formatJPNumber(game.level)}`;
  dom.lvDisplay.textContent = lvStr;
  dom.headerLvBadge.textContent = lvStr;
  const ml = multLog10();
  dom.multDisplay.textContent = infinityRankOf(ml) > 0 ? `×${formatBeyondInfinity(ml)}` : `×${formatJPNumber(game.mult)}`;
  dom.comboText.textContent = `${game.games}G`;

  if (game.state === STATE.ISSEN) {
    dom.stateBadge.textContent = "一閃RUSH";
    dom.stateBadge.className = "px-1.5 py-0.5 rounded text-[9px] font-black bg-rose-950 text-rose-300 border border-rose-500 leading-none";
  } else if (game.state === STATE.ST7) {
    dom.stateBadge.textContent = "7揃いST";
    dom.stateBadge.className = "px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-950 text-amber-300 border border-amber-400 leading-none";
  } else if (game.state === STATE.MAOU_CHARGE || game.state === STATE.MAOU_TIMING || game.state === STATE.MAOU_HITSTOP) {
    dom.stateBadge.textContent = "魔王戦";
    dom.stateBadge.className = "px-1.5 py-0.5 rounded text-[9px] font-black bg-rose-950 text-amber-300 border border-rose-400 leading-none";
  } else if (game.isSuperAT) {
    dom.stateBadge.textContent = "裏・神覚醒";
    dom.stateBadge.className = "px-1.5 py-0.5 rounded text-[9px] font-black bg-fuchsia-950 text-rainbow border border-fuchsia-400 leading-none";
  } else if (game.timeLeft <= 10 && game.state === STATE.NORMAL) {
    dom.stateBadge.textContent = "高確";
    dom.stateBadge.className = "px-1.5 py-0.5 rounded text-[9px] font-black bg-purple-950 text-purple-300 border border-purple-400 leading-none";
  } else {
    dom.stateBadge.textContent = "通常AT";
    dom.stateBadge.className = "px-1.5 py-0.5 rounded text-[9px] font-black bg-cyan-950 text-cyan-300 border border-cyan-500/60 leading-none";
  }

  dom.issenHud.classList.toggle("hidden", game.state !== STATE.ISSEN);
  dom.st7Hud.classList.toggle("hidden", game.state !== STATE.ST7);

  if (game.state === STATE.ST7) {
    dom.timerDisplay.textContent = Math.max(0, game.stTimeLeft).toFixed(2);
    dom.timerDisplay.className = "font-digital text-2xl font-black leading-none tracking-wider text-amber-300 mt-0.5";
    const nextRed = 15 * Math.pow(2, game.st7Combo);
    dom.st7RateText.textContent = game.isSuperAT ? "7揃い 1/12 (継続率94%)" : "7揃い 1/15 (継続率90%)";
    dom.st7ComboText.textContent = `ST ${game.st7Combo}連 / NEXT 赤7: ×${formatJPNumber(nextRed)}`;
  } else if (game.state === STATE.ISSEN) {
    dom.issenComboText.textContent = `${game.issenCombo}連!! (PUSHで倍々!!)`;
    dom.timerDisplay.textContent = Math.max(0, game.timeLeft).toFixed(2);
    dom.timerDisplay.className = "font-digital text-2xl font-black leading-none tracking-wider text-rose-400 mt-0.5";
  } else if (game.state === STATE.MAOU_CHARGE) {
    dom.timerDisplay.textContent = Math.max(0, game.chargeTime).toFixed(2);
    dom.timerDisplay.className = "font-digital text-2xl font-black leading-none tracking-wider text-rose-500 animate-pulse mt-0.5";
  } else {
    dom.timerDisplay.textContent = game.anomalyTimerBug ? "77.77" : Math.max(0, game.timeLeft).toFixed(2);
    dom.timerDisplay.className = `font-digital text-2xl font-black leading-none tracking-wider mt-0.5 ${
      game.anomalyTimerBug ? "text-rainbow" :
      game.timeLeft <= 5 ? "text-rose-500 animate-pulse" :
      game.isSuperAT ? "text-rainbow" : "text-cyan-300"
    }`;
  }
}

export function drawSlumpGraph() {
  const rect = dom.slumpCanvas.getBoundingClientRect();
  const w = Math.max(120, Math.floor(rect.width));
  const h = Math.max(60, Math.floor(rect.height));
  dom.slumpCanvas.width = w;
  dom.slumpCanvas.height = h;
  const g = dom.slumpCanvas.getContext("2d");
  g.clearRect(0, 0, w, h);

  g.strokeStyle = "rgba(63,63,70,0.45)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, h * 0.5);
  g.lineTo(w, h * 0.5);
  g.stroke();

  const pts = game.slumpLog;
  if (pts.length < 2) return;
  const maxG = Math.max(1, pts[pts.length - 1].g);
  const minV = pts[0].val;
  const maxV = Math.max(minV + 1, ...pts.map(p => Number.isFinite(p.val) ? p.val : 308));

  g.strokeStyle = "#38bdf8";
  g.lineWidth = 2;
  g.beginPath();
  pts.forEach((p, idx) => {
    const x = 6 + ((p.g / maxG) * (w - 12));
    const v = Number.isFinite(p.val) ? p.val : maxV;
    const y = h - 8 - (((v - minV) / (maxV - minV)) * (h - 16));
    if (idx === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  });
  g.stroke();

  pts.forEach(p => {
    if (!p.marker) return;
    const x = 6 + ((p.g / maxG) * (w - 12));
    const v = Number.isFinite(p.val) ? p.val : maxV;
    const y = h - 8 - (((v - minV) / (maxV - minV)) * (h - 16));
    g.font = "bold 9px sans-serif";
    g.textAlign = "center";
    if (p.marker === "god") { g.fillStyle = "#e879f9"; g.fillText("★", x, y); }
    else if (p.marker === "special") { g.fillStyle = "#fb7185"; g.fillText("★", x, y); }
    else if (p.marker === "super") { g.fillStyle = "#facc15"; g.fillText("▲", x, y); }
  });
}

export function openXShare() {
  const m = MACHINES[runtime.selectedMachineIdx];
  const t = getDamageTitle(game.finalDamage);
  const text = `【魔王ワンパンRTA】\n機種：${m.name}\n最終ダメージ：${formatJPNumber(game.finalDamage)}\n称号：『${t.title}』\n戦績：${game.games}G / 最大一閃${game.maxIssenThisRun}連 / 上位${game.superLoops}ループ\n#魔王ワンパンRTA`;
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

export function bindModalAndUtilityEvents() {
  dom.vibToggle.addEventListener("click", () => {
    runtime.vibEnabled = !runtime.vibEnabled;
    dom.vibToggle.textContent = runtime.vibEnabled ? "📳 振動ON" : "📳 振動OFF";
    dom.vibToggle.className = runtime.vibEnabled
      ? "py-1.5 px-2 rounded-lg bg-zinc-800 border border-cyan-500/60 text-[10px] font-black text-cyan-200 active:scale-95"
      : "py-1.5 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-[10px] font-black text-zinc-500 active:scale-95";
  });

  dom.muteToggle.addEventListener("click", () => {
    sound.init();
    sound.setMuted(!sound.muted);
    dom.muteToggle.textContent = sound.muted ? "🔇 音OFF" : "🔊 音ON";
  });

  dom.backSeatBtn.addEventListener("click", () => {
    sound.stopBgm();
    runtime.isHolding = false;
    game.state = STATE.STANDBY;
    dom.resultOverlay.classList.add("hidden");
    dom.choiceOverlay.classList.add("hidden");
    dom.blackoutOverlay.classList.add("hidden");
    dom.maouPrompt.classList.add("hidden");
    dom.titleOverlay.classList.remove("hidden");
    setPushMode("blue", "PUSH", "長押しオート", false);
    updateHUD();
  });

  dom.shareBtn.addEventListener("click", openXShare);
  if (dom.resRankBtn) {
    dom.resRankBtn.addEventListener("click", () => openModal("ranking"));
  }
  dom.modalOpenBtn.addEventListener("click", () => openModal("ach"));
  dom.modalCloseBtn.addEventListener("click", () => dom.customModal.classList.add("hidden"));

  dom.modalTabs.forEach(tab => {
    tab.addEventListener("click", () => switchModalTab(tab.dataset.tab));
  });

  dom.rankFilterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      activeRankingFilter = btn.dataset.rfilter;
      dom.rankFilterBtns.forEach(b => {
        b.className = b.dataset.rfilter === activeRankingFilter
          ? "rank-filter-btn py-1 rounded-lg bg-cyan-700 text-white text-[10px] font-black"
          : "rank-filter-btn py-1 rounded-lg bg-zinc-800 text-zinc-300 text-[10px] font-black";
      });
      renderRankingList();
    });
  });

  if (dom.playerNameInput) {
    dom.playerNameInput.addEventListener("change", () => {
      dom.playerNameInput.value = setPlayerName(dom.playerNameInput.value);
    });
  }

  dom.testLampBtn.addEventListener("click", () => flashLamps(650));
  dom.testSeBtn.addEventListener("click", () => { sound.init(); sound.playKyuin(1); });

  dom.resetDataBtn.addEventListener("click", () => {
    if (!runtime.resetConfirm) {
      runtime.resetConfirm = true;
      dom.resetDataBtn.textContent = "本当に初期化しますか？（再タップ）";
      return;
    }
    resetSave();
    runtime.resetConfirm = false;
    dom.resetDataBtn.textContent = "データを初期化する";
    renderModal();
    updateUnreadDot();
  });
}
