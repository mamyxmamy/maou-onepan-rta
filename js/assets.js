// =========================================================================
// Phase 2 外部PNGアセットプリローダー
// 未配置・読み込み失敗時は自動で sprites.js のフォールバック描画へ切り替わる
// =========================================================================

import { ASSET_MANIFEST } from "./config.js?v=8";

export const ENABLE_EXTERNAL_ASSETS = true;

const loadedImages = new Map();
let preloadPromise = null;

function loadSingleImage(key, src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      loadedImages.set(key, img);
      resolve({ key, ok: true });
    };
    img.onerror = () => {
      resolve({ key, ok: false });
    };
    img.src = src;
  });
}

export function preloadAssets() {
  if (preloadPromise) return preloadPromise;
  if (!ENABLE_EXTERNAL_ASSETS) {
    preloadPromise = Promise.resolve({ enabled: false, loaded: 0, total: Object.keys(ASSET_MANIFEST).length });
    return preloadPromise;
  }
  const entries = Object.entries(ASSET_MANIFEST);
  preloadPromise = Promise.all(entries.map(([k, src]) => loadSingleImage(k, src))).then(results => {
    const loaded = results.filter(r => r.ok).length;
    return { enabled: true, loaded, total: entries.length };
  });
  return preloadPromise;
}

/**
 * 読み込み済みHTMLImageElementを返す。未ロード／未配置時は null を返す。
 */
export function getAssetImage(key) {
  const img = loadedImages.get(key);
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

/**
 * リール図柄コード（R7, RB7, GOD, CH, WM, BL, BAR, RP）に対応するアセットキーを返す。
 */
export const SYMBOL_TO_ASSET_KEY = {
  R7: "sym_red7",
  RB7: "sym_rainbow7",
  GOD: "sym_god",
  CH: "sym_cherry",
  WM: "sym_suika",
  BL: "sym_bell",
  BAR: "sym_bar",
  RP: "sym_replay"
};
