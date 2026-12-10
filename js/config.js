// =========================================================================
// 3機種スペック・確率テーブル・称号・実績・カスタム定義・Phase 2アセットマニフェスト
// =========================================================================

// PV撮影用テストモード（test.html が window.__TEST_MODE__ を立てる）
export const TEST_MODE = typeof window !== "undefined" && window.__TEST_MODE__ === true;
export const STORAGE_KEY = TEST_MODE ? "maou_onepan_rta_test_v1" : "maou_onepan_rta_final_v1";

export const STATE = Object.freeze({
  STANDBY: "STANDBY",
  NORMAL: "NORMAL",
  ISSEN: "ISSEN",
  ST7: "ST7",
  CHOICE: "CHOICE",
  FREEZE: "FREEZE",
  MAOU_CHARGE: "MAOU_CHARGE",
  MAOU_TIMING: "MAOU_TIMING",
  MAOU_HITSTOP: "MAOU_HITSTOP",
  RESULT: "RESULT"
});

// 日本語命数法（万〜無量大数）
export const JP_UNITS = [
  "", "万", "億", "兆", "京", "垓", "𥝱", "穣", "溝", "澗",
  "正", "載", "極", "恒河沙", "阿僧祇", "那由他", "不可思議", "無量大数"
];

export const ENEMY_KEYS = ["slime", "goblin", "skeleton", "dragon"];

// 3機種スペック（通常AT 30.00秒固定 / 上位AT 15.00秒固定 ※時間上乗せなし）
export const MACHINES = [
  {
    id: "hero",
    name: "王道・勇者ver",
    tag: "バランス型",
    tagCls: "bg-cyan-900 text-cyan-200",
    desc: "レア役1/18・一閃65%(80%/上位90%)・7揃いST35%",
    weakRate: 1 / 30,
    strongRate: 1 / 60,
    kakuteiRate: 1 / 400,
    godRate: 1 / 1500,
    issenShare: 0.65,
    issenCont: 0.80,
    issenSuperCont: 0.90,
    bellRate: 1 / 15,
    replayRate: 1 / 7.3
  },
  {
    id: "shura",
    name: "修羅・一閃ver",
    tag: "波荒・0G連特化",
    tagCls: "bg-rose-900 text-rose-200",
    desc: "7揃いSTなし・特化100%一閃!! 継続90%(上位96%)",
    weakRate: 1 / 30,
    strongRate: 1 / 60,
    kakuteiRate: 1 / 400,
    godRate: 1 / 1500,
    issenShare: 1.0,
    issenCont: 0.90,
    issenSuperCont: 0.96,
    bellRate: 1 / 10,
    replayRate: 1 / 8.5
  },
  {
    id: "god",
    name: "虚無・GODver",
    tag: "一撃特化",
    tagCls: "bg-amber-900 text-amber-200",
    desc: "通常レア役1/35と重いがGODフリーズ1/500!!",
    weakRate: 1 / 58,
    strongRate: 1 / 115,
    kakuteiRate: 1 / 400,
    godRate: 1 / 500,
    issenShare: 0.65,
    issenCont: 0.80,
    issenSuperCont: 0.90,
    bellRate: 1 / 20,
    replayRate: 1 / 6.5
  }
];

// テストモード：全機種の確率を撮影用に底上げする（本番の数値には影響しない）
if (TEST_MODE) {
  MACHINES.forEach(m => {
    m.weakRate = 1 / 3;
    m.strongRate = 1 / 4;
    m.kakuteiRate = 1 / 8;
    m.godRate = 1 / 10;
    m.issenCont = 0.95;
    m.issenSuperCont = 0.97;
    m.bellRate = 1 / 3;
    m.replayRate = 1 / 3;
  });
}

// 実績（全11種 ※先バレ関連実績なし）
export const ACHIEVEMENTS = [
  { id: "first_clear", name: "初ワンパン", desc: "魔王を初めてワンパンする" },
  { id: "god_freeze", name: "GOD降臨", desc: "ロングフリーズ(GOD)を引く" },
  { id: "issen_15", name: "終わらない一閃", desc: "一閃RUSHで15連以上継続させる" },
  { id: "st7_5", name: "7揃いマスター", desc: "7揃いSTで5連以上継続させる" },
  { id: "super_5", name: "ツラヌキの申し子", desc: "上位ATを5ループ以上させる" },
  { id: "just_hit", name: "完璧なる一撃", desc: "魔王ワンパンでJUST(×50)を決める" },
  { id: "choice_win", name: "3択エスパー", desc: "突発3択チャレンジで正解する" },
  { id: "kakenuke", name: "駆け抜けの美学", desc: "特化0回・引き戻しなしで終了する" },
  { id: "push_150", name: "ボタン破壊者", desc: "1プレイ中にPUSHを150回以上押す" },
  { id: "dmg_kei", name: "1京突破", desc: "最終ダメージ1京以上を達成" },
  { id: "dmg_muryo", name: "無量大数到達", desc: "最終ダメージ1無量大数以上を達成" }
];

// 筐体カスタム（告知ランプ4色 / 確定音3種 / カットイン文言3種）
export const CUSTOM_LAMP = [
  { id: "red", name: "真紅（標準）", req: 0 },
  { id: "green", name: "サイバーグリーン", req: 1 },
  { id: "gold", name: "黄金ゴッド", req: 3 },
  { id: "rainbow", name: "レインボー固定", req: 6 }
];

export const CUSTOM_SE = [
  { id: "kyuin", name: "標準キュイン", req: 0 },
  { id: "triple", name: "キュイン3連", req: 2 },
  { id: "siren", name: "激熱サイレン", req: 5 }
];

export const CUSTOM_CUTIN = [
  { id: "std", name: "標準スタイル", req: 0 },
  { id: "noujiru", name: "脳汁ネタスタイル", req: 2 },
  { id: "limit", name: "限界突破スタイル", req: 4 }
];

// Phase 2 で配置予定の外部PNGアセット一覧
export const ASSET_MANIFEST = {
  bg_castle_sky: "./assets/bg_castle_sky.png",
  bg_god_aura: "./assets/bg_god_aura.png",
  hero_side1: "./assets/hero_side1.png",
  hero_side2: "./assets/hero_side2.png",
  hero_back_run1: "./assets/hero_back_run1.png",
  hero_back_run2: "./assets/hero_back_run2.png",
  hero_run12: "./assets/hero_run12.png",
  weapon_lv1_iron: "./assets/weapon_lv1_iron.png",
  weapon_lv2_gold: "./assets/weapon_lv2_gold.png",
  weapon_lv3_rainbow: "./assets/weapon_lv3_rainbow.png",
  hero_wings_rainbow: "./assets/hero_wings_rainbow.png",
  enemy_slime: "./assets/enemy_slime.png",
  enemy_goblin: "./assets/enemy_goblin.png",
  enemy_skeleton: "./assets/enemy_skeleton.png",
  enemy_dragon: "./assets/enemy_dragon.png",
  boss_maou_idle: "./assets/boss_maou_idle.png",
  boss_maou_charge: "./assets/boss_maou_charge.png",
  sym_red7: "./assets/sym_red7.png",
  sym_rainbow7: "./assets/sym_rainbow7.png",
  sym_god: "./assets/sym_god.png",
  sym_cherry: "./assets/sym_cherry.png",
  sym_suika: "./assets/sym_suika.png",
  sym_bell: "./assets/sym_bell.png",
  sym_bar: "./assets/sym_bar.png",
  sym_replay: "./assets/sym_replay.png",
  kv_title: "./assets/kv_title.png"
};
