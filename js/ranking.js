// =========================================================================
// Firebase Firestore オンラインランキング連携モジュール
// - FIREBASE_CONFIG を設定すると自動的に Firestore オンラインランキングへ接続
// - 未設定時・オフライン時は localStorage ローカルランキングへ安全にフォールバック
// =========================================================================

import { MACHINES, TEST_MODE } from "./config.js?v=8";
import { formatJPNumber, getDamageTitle, infinityRankOf, formatBeyondInfinity } from "./state.js?v=48";

/**
 * Firebase プロジェクト設定（公開時にご自身の Firebase コンソールから取得した値を設定）
 * apiKey と projectId が空のままの場合はローカルランキングモードで安全に動作します。
 */
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBOn6WWZEg0ftZCJlA9C_C6GvmNRTiGuGE",
  authDomain: "maou-onepan-rta.firebaseapp.com",
  projectId: "maou-onepan-rta",
  storageBucket: "maou-onepan-rta.firebasestorage.app",
  messagingSenderId: "618975720676",
  appId: "1:618975720676:web:fe241b051fd0da872ee8f1"
};

const LOCAL_RANKING_KEY = "maou_onepan_rta_ranking_v1";
const PLAYER_NAME_KEY = "maou_onepan_rta_player_name_v1";
const COLLECTION_NAME = "scores";
const FIREBASE_SDK_VERSION = "10.14.1";

let dbInstance = null;
let firestoreApi = null;
let initAttempted = false;

export function isFirebaseConfigured() {
  return Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
}

export function getRankingMode() {
  return dbInstance ? "online" : "local";
}

export function getPlayerName() {
  try {
    const raw = localStorage.getItem(PLAYER_NAME_KEY);
    if (raw && raw.trim()) return raw.trim().slice(0, 12);
  } catch (e) {}
  return "名無しの勇者";
}

export function setPlayerName(name) {
  const cleaned = String(name || "").trim().slice(0, 12) || "名無しの勇者";
  try {
    localStorage.setItem(PLAYER_NAME_KEY, cleaned);
  } catch (e) {}
  return cleaned;
}

export function toLog10Damage(dmg, log10val) {
  if (typeof log10val === "number" && Number.isFinite(log10val)) {
    return Math.min(999999, Math.max(0, log10val));
  }
  if (!Number.isFinite(dmg)) return 999999;
  return Math.log10(Math.max(1, dmg));
}

async function ensureFirestore() {
  if (!isFirebaseConfigured()) return null;
  if (dbInstance) return dbInstance;
  if (initAttempted) return null;
  initAttempted = true;

  try {
    const appMod = await import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app.js`);
    const fsMod = await import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-firestore.js`);
    const app = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(FIREBASE_CONFIG);
    dbInstance = fsMod.getFirestore(app);
    firestoreApi = fsMod;
    return dbInstance;
  } catch (err) {
    console.warn("Firebase init failed, falling back to local ranking:", err);
    return null;
  }
}

function loadLocalScores() {
  try {
    const raw = localStorage.getItem(LOCAL_RANKING_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function saveLocalScore(entry) {
  try {
    const list = loadLocalScores();
    list.push(entry);
    list.sort((a, b) => (b.log10Damage || 0) - (a.log10Damage || 0));
    localStorage.setItem(LOCAL_RANKING_KEY, JSON.stringify(list.slice(0, 100)));
  } catch (e) {}
}

/**
 * 1プレイ確定時のスコアを登録する（オンライン設定時はFirestore、未設定時はローカル保存）
 */
export async function submitScore({ machineIdx, finalDamage, finalLog10, games, maxIssen, superLoops }) {
  if (TEST_MODE) return false; // テストモードの記録はランキングへ送らない
  const machine = MACHINES[machineIdx] || MACHINES[0];
  const titleObj = getDamageTitle(finalDamage, finalLog10);
  const entry = {
    playerName: getPlayerName(),
    machineId: machine.id,
    machineName: machine.name,
    log10Damage: toLog10Damage(finalDamage, finalLog10),
    displayDamage: infinityRankOf(finalLog10 || 0) > 0 ? formatBeyondInfinity(finalLog10) : formatJPNumber(finalDamage),
    title: titleObj.title,
    games: Number(games) || 0,
    maxIssen: Number(maxIssen) || 0,
    superLoops: Number(superLoops) || 0,
    createdAt: Date.now()
  };

  // ローカルへは常にバックアップ保存
  saveLocalScore(entry);

  const db = await ensureFirestore();
  if (db && firestoreApi) {
    try {
      await firestoreApi.addDoc(firestoreApi.collection(db, COLLECTION_NAME), {
        ...entry,
        serverAt: firestoreApi.serverTimestamp()
      });
      return { ok: true, mode: "online", entry };
    } catch (err) {
      console.warn("Firestore submitScore failed:", err);
    }
  }
  return { ok: true, mode: "local", entry };
}

/**
 * TOP10ランキングを取得する（machineFilter: "all" | "hero" | "shura" | "god"）
 */
export async function fetchTopScores(machineFilter = "all", limitCount = 10) {
  const db = await ensureFirestore();
  if (db && firestoreApi) {
    try {
      const colRef = firestoreApi.collection(db, COLLECTION_NAME);
      const q = machineFilter === "all"
        ? firestoreApi.query(colRef, firestoreApi.orderBy("log10Damage", "desc"), firestoreApi.limit(limitCount))
        : firestoreApi.query(
            colRef,
            firestoreApi.where("machineId", "==", machineFilter),
            firestoreApi.orderBy("log10Damage", "desc"),
            firestoreApi.limit(limitCount)
          );
      const snap = await firestoreApi.getDocs(q);
      const items = snap.docs.map(d => d.data());
      return { mode: "online", items };
    } catch (err) {
      console.warn("Firestore fetchTopScores failed, falling back to local:", err);
    }
  }

  let list = loadLocalScores();
  if (machineFilter !== "all") {
    list = list.filter(x => x.machineId === machineFilter);
  }
  list.sort((a, b) => (b.log10Damage || 0) - (a.log10Damage || 0));
  return { mode: "local", items: list.slice(0, limitCount) };
}
