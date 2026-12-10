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
  formatBeyondInfinity, beyondInfinityParts, formatMultLog
} from "./state.js?v=48";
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
  dom.superIntro = document.getElementById("super-intro");
  dom.superIntroInner = document.getElementById("super-intro-inner");
  dom.superIntroSub = document.getElementById("super-intro-sub");
  dom.superFlash = document.getElementById("super-flash");
  dom.blackoutLine = document.getElementById("blackout-line");
  dom.blackoutText = document.getElementById("blackout-text");
  dom.blackoutImg = document.getElementById("blackout-img");
  dom.blackoutSub = document.getElementById("blackout-sub");

  dom.titleOverlay = document.getElementById("title-overlay");
  dom.machinePicker = document.getElementById("machine-picker");
  dom.machinePrev = document.getElementById("machine-prev");
  dom.machineNext = document.getElementById("machine-next");
  dom.machineTag = document.getElementById("machine-tag");
  dom.machineName = document.getElementById("machine-name");
  dom.machinePlate = document.getElementById("machine-plate");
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
  dom.resJudge = document.getElementById("res-judge"); dom.resRates = document.getElementById("res-rates");
  dom.resLv = document.getElementById("res-lv"); dom.resMult = document.getElementById("res-mult"); dom.resSt7 = document.getElementById("res-st7");
  dom.resTime = document.getElementById("res-time"); dom.resSetting = document.getElementById("res-setting");
  dom.slumpCanvas = document.getElementById("slump-canvas");
  dom.retryBtn = document.getElementById("retry-btn");
  dom.resRankBtn = document.getElementById("res-rank-btn");
  dom.shareBtn = document.getElementById("share-btn");

  dom.comboText = document.getElementById("combo-text");
  dom.pushBtn = document.getElementById("push-btn");
  dom.pushImg = document.getElementById("push-img");
  dom.pushLabel = document.getElementById("push-label");
  dom.pushSub = document.getElementById("push-sub");
  dom.vibToggle = document.getElementById("vib-toggle"); dom.vibImg = document.getElementById("vib-img"); dom.muteImg = document.getElementById("mute-img");
  dom.muteToggle = document.getElementById("mute-toggle");
  dom.modalOpenBtn = document.getElementById("modal-open-btn");
  dom.unreadDot = document.getElementById("unread-dot");
  dom.backSeatBtn = document.getElementById("back-seat-btn");
  dom.resBackBtn = document.getElementById("res-back-btn");

  dom.customModal = document.getElementById("custom-modal");
  dom.modalCloseBtn = document.getElementById("modal-close-btn");
  dom.modalTabs = Array.from(document.querySelectorAll(".modal-tab"));
  dom.tabAch = document.getElementById("tab-ach");
  dom.tabRanking = document.getElementById("tab-ranking");
  dom.tabCustom = document.getElementById("tab-custom");
  dom.tabStats = document.getElementById("tab-stats");
  dom.tabSpec = document.getElementById("tab-spec");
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
  dom.pushBtn.className = "push-btn relative overflow-hidden w-[118px] h-[82px] flex flex-col items-center justify-center text-white shrink-0";
  if (mode === "red") dom.pushBtn.classList.add("mode-red");
  if (mode === "gold") dom.pushBtn.classList.add("mode-gold");
  if (mode === "rainbow") dom.pushBtn.classList.add("mode-rainbow");
  if (hot) dom.pushBtn.classList.add("hot-bounce");
  dom.pushLabel.textContent = label;
  dom.pushSub.textContent = sub;
  if (dom.pushImg) {
    const src = PUSH_IMGS[label] || "assets/push_blue.png";
    dom.pushImg.dataset.cur = src;
    if (!dom.pushImg.src.endsWith(src)) dom.pushImg.src = src;
  }
}

const PUSH_IMGS = {
  "PUSH": "assets/push_blue.png",
  "一閃!!": "assets/push_issen.png",
  "7揃いST": "assets/push_seven.png",
  "GOD PUSH": "assets/push_god.png",
  "決戦!!": "assets/push_kessen.png",
  "もう1回!!": "assets/push_retry.png",
  "神覚醒": "assets/push_kakusei.png",
  "ワンパン!!": "assets/push_onepan.png",
};

export function flashPushAnomalyLabel() {
  if (!dom.pushImg) return;
  dom.pushImg.src = "assets/push_god.png";
  setTimeout(() => {
    if (dom.pushImg.dataset.cur) dom.pushImg.src = dom.pushImg.dataset.cur;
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


// ===== 確率表（1回完走で解放） =====
function rateText(r) {
  if (!r || r <= 0) return "-";
  const d = 1 / r;
  return "1/" + (d >= 100 ? Math.round(d).toLocaleString("ja-JP") : d.toFixed(1));
}
function pctText(r) { return (r * 100).toFixed(r * 100 % 1 === 0 ? 0 : 1) + "%"; }

export function renderSpec() {
  if (!dom.tabSpec) return;
  if ((saveData.stats.plays || 0) < 1) {
    dom.tabSpec.innerHTML = `<div class="p-4 rounded-xl bg-zinc-900 border border-zinc-800 text-center space-y-1.5">
      <div class="text-2xl">🔒</div>
      <div class="font-black text-zinc-200">確率表はまだ解放されていません</div>
      <div class="text-[10px] text-zinc-400">まずは1回、魔王をワンパンして完走してみよう。<br>完走すると全機種の確率が見られるようになります。</div>
    </div>`;
    return;
  }
  const row = (k, v) => `<div class="flex justify-between gap-2"><span class="text-zinc-400">${k}</span><span class="text-white text-right">${v}</span></div>`;
  const machineCards = MACHINES.map(m => {
    const combined = m.weakRate + m.strongRate + m.kakuteiRate;
    return `<div class="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1 font-bold">
      <div class="font-black text-cyan-300">${m.name}</div>
      ${row("GOD（ロングフリーズ）", rateText(m.godRate))}
      ${row("確定役（中段チェリー）", rateText(m.kakuteiRate))}
      ${row("強レア役（強チェリー/チャンス目）", rateText(m.strongRate))}
      ${row("弱レア役（弱チェリー/スイカ）", rateText(m.weakRate))}
      ${row("レア役合算", rateText(combined))}
      ${row("ベル揃い（EXP+50%）", rateText(m.bellRate))}
      ${row("リプレイ揃い（+0.5秒）", rateText(m.replayRate))}
      ${row("特化振り分け", m.issenShare >= 1 ? "一閃100%" : `一閃 ${pctText(m.issenShare)} / 7揃いST ${pctText(1 - m.issenShare)}`)}
      ${row("一閃継続率", `通常 ${pctText(m.issenCont)} / 上位 ${pctText(m.issenSuperCont)}`)}
      ${row("一閃の1打", m.id === "shura" ? "×10→×30→×100→×300（修羅専用）" : "×5→×10→×20→×50")}
    </div>`;
  }).join("");
  dom.tabSpec.innerHTML = `
    <div class="text-[10px] text-zinc-500 font-bold">※確率は毎ゲーム独立抽選。設定はプレイ開始ごとに1〜6を均等抽選。</div>
    ${machineCards}
    <div class="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1 font-bold">
      <div class="font-black text-amber-300">特化ゾーン突入率</div>
      ${row("確定役から", "100%")}
      ${row("強レア役から", "40%")}
      ${row("弱レア役から", "10%")}
      ${row("通常攻撃から（謎当選）", "0.2%")}
      ${row("一閃RUSH", "1打×5→×10→×20→×50と連数で加速（修羅は専用ラダー）、2連目以降は継続抽選に外れるまで継続")}
      ${row("7揃いST", "7揃い 1/15（上位 1/12）・虹7は15%・倍率 15×2^(連数-1)")}
    </div>
    <div class="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1 font-bold">
      <div class="font-black text-fuchsia-300">上位AT（裏・神覚醒RUSH）中</div>
      ${row("レア役合算", "1/10（弱 1/19・強 1/24・確定 1/200）")}
      ${row("レア役の倍率", "通常時の10倍（×20 / ×50 / ×1000）")}
      ${row("ベル / リプレイ", "確率2倍（上位中も上昇）")}
      ${row("リプレイの時間", "通常 +0.5秒 / 上位中 +0.2秒")}
      ${row("GOD", "通常時の2倍の確率で抽選（当選で×7777＋30秒）")}
    </div>
    <div class="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1 font-bold">
      <div class="font-black text-emerald-300">3択チャレンジ＆魔王戦</div>
      ${row("3択の発生", "残り10秒未満で毎ゲーム5%（1プレイ1回まで）")}
      ${row("3択の報酬", "正解 ×100倍 / ハズレ ×2倍")}
      ${row("確定ナビ率", "設定1〜3: 8% / 設定4: 25% / 設定5〜6: 55% / 上位中: 75%")}
      ${row("魔王JUST判定", "中心±0.09: JUST ×50 / ±0.22: GREAT ×5 / ±0.38: GOOD ×2 / それ以外 MISS ×1")}
    </div>
    <div class="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1 font-bold">
      <div class="font-black text-rose-300">引き戻し（ツラヌキ）</div>
      ${row("通常AT終了時", "基本25% / 最終ダメージ1兆以上 50% / 1京以上 75%")}
      ${row("上位ATの継続", "50%")}
      ${row("設定ボーナス", "（設定−1）×3.5% を加算（上限92%）")}
      ${row("GOD揃い", "×7777倍＋桁ブースト＋上位AT確定＋残り時間30秒")}
    </div>`;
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
  dom.tabSpec.classList.toggle("hidden", tabKey !== "spec");
  if (tabKey === "spec") renderSpec();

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
    <div class="flex justify-between"><span class="text-zinc-400">総回転数</span><span class="text-white">${(s.totalGames || 0).toLocaleString("ja-JP")}G</span></div>
    ${(() => {
      const G = s.totalGames || 0;
      const rt = (n) => G > 0 && n > 0 ? `1/${(G / n).toFixed(1)}` : "―";
      const row = (k, n, cls) => `<div class="flex justify-between"><span class="text-zinc-400">${k}</span><span class="${cls}">${rt(n)}<span class="text-zinc-500 text-[9px]"> (${n || 0}回)</span></span></div>`;
      return row("通算レア役合算", (s.lifeWeak || 0) + (s.lifeStrong || 0) + (s.lifeKakutei || 0) + (s.godCount || 0), "text-amber-300")
        + row("通算・弱レア役", s.lifeWeak, "text-zinc-200")
        + row("通算・強レア役", s.lifeStrong, "text-zinc-200")
        + row("通算・確定役", s.lifeKakutei, "text-fuchsia-300")
        + row("通算・GOD", s.godCount, "text-rainbow")
        + row("通算・一閃RUSH突入", s.lifeIssen, "text-rose-300")
        + row("通算・7揃いST突入", s.lifeSeven, "text-yellow-300")
        + `<div class="text-[8px] text-zinc-600 pt-0.5">※小役の通算集計は途中バージョンから開始（それ以前の分は含みません）</div>`;
    })()}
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
  if (dom.machinePlate) dom.machinePlate.src = `assets/plate_${m.id}.png`;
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
  const bp = beyondInfinityParts(ml);
  if (bp) {
    dom.multDisplay.innerHTML = bp.trailing
      ? `<span class="block text-xs leading-tight">×${bp.head}</span><span class="block text-[10px] leading-tight text-zinc-100">${bp.trailing}</span>`
      : `×${bp.head}!!`;
  } else {
    dom.multDisplay.textContent = `×${formatMultLog(ml)}`;
  }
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

  const pts = game.slumpLog;
  const padL = 36, padR = 6, padT = 8, padB = 15;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxG = Math.max(1, pts.length ? pts[pts.length - 1].g : 1);
  const minV = pts.length ? pts[0].val : 0;
  const maxV = pts.length ? Math.max(minV + 1, ...pts.map(p => Number.isFinite(p.val) ? p.val : 308)) : minV + 1;
  const fmtY = (v) => (v >= 7 ? `10^${Math.floor(v)}` : `${Math.round(Math.pow(10, v))}`);

  // 横グリッド＋縦軸（火力）の値
  g.font = "8px sans-serif";
  for (let i = 0; i <= 2; i++) {
    const fr = i / 2;
    const y = padT + plotH * (1 - fr);
    g.strokeStyle = "rgba(63,63,70,0.45)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(padL, y);
    g.lineTo(w - padR, y);
    g.stroke();
    g.fillStyle = "#a1a1aa";
    g.textAlign = "right";
    g.fillText(fmtY(minV + (maxV - minV) * fr), padL - 3, y + 3);
  }
  // 横軸（ゲーム数）の値
  g.fillStyle = "#a1a1aa";
  g.textAlign = "left";
  g.fillText("0", padL, h - 4);
  g.textAlign = "center";
  g.fillText(`${Math.floor(maxG / 2)}`, padL + plotW / 2, h - 4);
  g.textAlign = "right";
  g.fillText(`${maxG}`, w - padR, h - 4);
  // 軸名
  g.fillStyle = "#71717a";
  g.textAlign = "left";
  g.fillText("火力", 2, 8);
  g.textAlign = "right";
  g.fillText("ゲーム数", w - padR, 8);

  if (pts.length < 2) return;

  const X = (p) => padL + ((p.g / maxG) * plotW);
  const Y = (p) => {
    const v = Number.isFinite(p.val) ? p.val : maxV;
    return padT + plotH * (1 - ((v - minV) / (maxV - minV)));
  };

  g.strokeStyle = "#38bdf8";
  g.lineWidth = 2;
  g.beginPath();
  pts.forEach((p, idx) => {
    if (idx === 0) g.moveTo(X(p), Y(p));
    else g.lineTo(X(p), Y(p));
  });
  g.stroke();

  pts.forEach(p => {
    if (!p.marker) return;
    g.font = "bold 9px sans-serif";
    g.textAlign = "center";
    if (p.marker === "god") { g.fillStyle = "#e879f9"; g.fillText("★", X(p), Y(p)); }
    else if (p.marker === "special") { g.fillStyle = "#fb7185"; g.fillText("★", X(p), Y(p)); }
    else if (p.marker === "super") { g.fillStyle = "#facc15"; g.fillText("▲", X(p), Y(p)); }
  });
}

function loadLogoImage() {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 1500);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = "assets/logo_title.png";
  });
}

async function buildResultCardBlob(dmgText, t, m) {
  const W = 1200, H = 630;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0a0a14");
  bg.addColorStop(0.55, "#170b2e");
  bg.addColorStop(1, "#05050a");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 250, 40, W / 2, 250, 520);
  glow.addColorStop(0, "rgba(232,121,249,0.20)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  const borderGrad = g.createLinearGradient(0, 0, W, 0);
  borderGrad.addColorStop(0, "#38bdf8");
  borderGrad.addColorStop(0.5, "#e879f9");
  borderGrad.addColorStop(1, "#facc15");
  g.strokeStyle = borderGrad;
  g.lineWidth = 6;
  g.strokeRect(8, 8, W - 16, H - 16);

  g.textAlign = "center";
  const logo = await loadLogoImage();
  if (logo) {
    g.drawImage(logo, (W - 500) / 2, 26, 500, 167);
  } else {
    const tg = g.createLinearGradient(300, 0, 900, 0);
    tg.addColorStop(0, "#38bdf8"); tg.addColorStop(0.5, "#e879f9"); tg.addColorStop(1, "#facc15");
    g.fillStyle = tg;
    g.font = "900 72px sans-serif";
    g.fillText("爆速レベリングRTA", W / 2, 140);
  }

  g.fillStyle = "#a1a1aa";
  g.font = "900 26px sans-serif";
  g.fillText("F I N A L   O N E - P A N   D A M A G E", W / 2, 238);

  const dg = g.createLinearGradient(200, 0, 1000, 0);
  dg.addColorStop(0, "#facc15"); dg.addColorStop(0.35, "#fb7185"); dg.addColorStop(0.65, "#e879f9"); dg.addColorStop(1, "#38bdf8");
  g.fillStyle = dg;
  const dLen = dmgText.length;
  g.font = `900 ${dLen <= 12 ? 96 : dLen <= 20 ? 74 : dLen <= 30 ? 58 : 44}px sans-serif`;
  g.fillText(dmgText, W / 2, 338);

  g.fillStyle = "#fcd34d";
  g.font = "900 40px sans-serif";
  g.fillText(`『${t.title}』`, W / 2, 402);

  g.fillStyle = "#ffffff";
  g.font = "700 31px sans-serif";
  g.fillText(`機種：${m.name}　総消化：${game.games}G　最大一閃：${game.maxIssenThisRun}連　上位：${game.superLoops}ループ　判定：${game.lastJudge}`, W / 2, 462);

  const G = Math.max(1, game.games);
  const rt = (n) => n > 0 ? `1/${(G / n).toFixed(1)}` : "―";
  const rareTotal = game.runWeak + game.runStrong + game.runKakutei + game.godCount;
  g.fillStyle = "#d4d4d8";
  g.font = "700 28px sans-serif";
  g.fillText(`実績確率　レア役合算 ${rt(rareTotal)}（${rareTotal}回）　7揃いST ${rt(game.runSeven)}　GOD ${rt(game.godCount)}`, W / 2, 516);

  g.fillStyle = "#67e8f9";
  g.font = "700 25px sans-serif";
  g.fillText("爆速レベリングRTA　https://mamyxmamy.github.io/maou-onepan-rta/", W / 2, 578);

  return new Promise((resolve) => cv.toBlob(resolve, "image/png"));
}


export function showSuperIntro(subText) {
  if (!dom.superIntro || !dom.superIntroInner) return;
  if (subText && dom.superIntroSub) dom.superIntroSub.textContent = subText;
  if (dom.superFlash) {
    dom.superFlash.classList.remove("super-flash-play");
    void dom.superFlash.offsetWidth;
    dom.superFlash.classList.add("super-flash-play");
  }
  dom.superIntro.classList.remove("hidden");
  dom.superIntro.classList.add("flex");
  dom.superIntroInner.classList.remove("super-intro-play");
  void dom.superIntroInner.offsetWidth;
  dom.superIntroInner.classList.add("super-intro-play");
  setTimeout(() => {
    dom.superIntro.classList.add("hidden");
    dom.superIntro.classList.remove("flex");
  }, 1850);
}

export async function openXShare() {
  const m = MACHINES[runtime.selectedMachineIdx];
  const t = getDamageTitle(game.finalDamage, game.finalLog10);
  const dmgText = infinityRankOf(game.finalLog10) > 0 ? formatBeyondInfinity(game.finalLog10) : formatJPNumber(game.finalDamage);
  const text = `【爆速レベリングRTA】\n機種：${m.name}\n最終ダメージ：${dmgText}\n称号：『${t.title}』\n戦績：${game.games}G / 最大一閃${game.maxIssenThisRun}連 / 上位${game.superLoops}ループ\n#爆速レベリングRTA`;
  const openIntent = () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  try {
    const blob = await buildResultCardBlob(dmgText, t, m);
    if (blob) {
      const file = new File([blob], "bakusoku-leveling-rta-result.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "bakusoku-leveling-rta-result.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  openIntent();
}

export function bindModalAndUtilityEvents() {
  dom.vibToggle.addEventListener("click", () => {
    runtime.vibEnabled = !runtime.vibEnabled;
    if (dom.vibImg) {
      dom.vibImg.src = runtime.vibEnabled ? "assets/btn_vib_on.png" : "assets/btn_vib_off.png?v=48";
      dom.vibImg.alt = runtime.vibEnabled ? "振動ON" : "振動OFF";
    }
  });

  dom.muteToggle.addEventListener("click", () => {
    sound.init();
    sound.setMuted(!sound.muted);
    if (dom.muteImg) {
      dom.muteImg.src = sound.muted ? "assets/btn_snd_off.png?v=48" : "assets/btn_snd_on.png";
      dom.muteImg.alt = sound.muted ? "音OFF" : "音ON";
    }
  });

  const backToTitle = () => {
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
  };
  let backArmTimer = null;
  const disarmBack = () => {
    delete dom.backSeatBtn.dataset.armed;
    dom.backSeatBtn.textContent = "タイトルへ";
    dom.backSeatBtn.classList.remove("bg-rose-800", "border-rose-400");
  };
  dom.backSeatBtn.addEventListener("click", () => {
    const inRun = game.state !== STATE.STANDBY && game.state !== STATE.RESULT;
    if (inRun && !dom.backSeatBtn.dataset.armed) {
      dom.backSeatBtn.dataset.armed = "1";
      dom.backSeatBtn.textContent = "本当に戻る？";
      dom.backSeatBtn.classList.add("bg-rose-800", "border-rose-400");
      clearTimeout(backArmTimer);
      backArmTimer = setTimeout(disarmBack, 3000);
      return;
    }
    clearTimeout(backArmTimer);
    disarmBack();
    backToTitle();
  });
  if (dom.resBackBtn) dom.resBackBtn.addEventListener("click", backToTitle);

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
