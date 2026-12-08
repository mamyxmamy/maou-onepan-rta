// =========================================================================
// オフスクリーンCanvasドット絵スプライト＆実機風SVGリール図柄
// （Phase 2 以降は外部PNG未ロード時のフォールバック層として機能）
// =========================================================================

export function buildPixelSprite(grid, palette, scale = 3) {
  const h = grid.length;
  const w = grid[0].length;
  const c = document.createElement("canvas");
  c.width = w * scale;
  c.height = h * scale;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = grid[y][x];
      if (ch !== "." && palette[ch]) {
        g.fillStyle = palette[ch];
        g.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return c;
}

// 背面ダッシュ勇者（20×22）左足前・マント右なびき
const HERO_BACK_A = [
  "........YYYY........",
  "......BBCCCCBB......",
  ".....BCCCCCCCCB.....",
  ".....BCCWWWWCCB.....",
  ".....BCCCCCCCCB.....",
  "......BBBBBBBB......",
  "...BBBYYCCCCYYBBB...",
  "..BBRRRRRRRRRRRRBB..",
  "..BBRRrrrrrrrrRRBB..",
  ".BBRRRrrrrrrrrRRRBB.",
  ".BBRRRrrrrrrrrRRRRB.",
  ".BBRRRrrrrrrrrRRRRB.",
  "..BBRRrrrrrrrrRRRBB.",
  "...BBRrrrrrrrrRRBB..",
  "....BBRRRRRRRRRBB...",
  ".....BBCCCCCCBB.....",
  "....BBCC....CCBB....",
  "...BBDD......CCBB...",
  "...DDD........DDD...",
  "..............DDD...",
  "....................",
  "...................."
];

// 背面ダッシュ勇者（20×22）右足前・マント左なびき
const HERO_BACK_B = [
  "........YYYY........",
  "......BBCCCCBB......",
  ".....BCCCCCCCCB.....",
  ".....BCCWWWWCCB.....",
  ".....BCCCCCCCCB.....",
  "......BBBBBBBB......",
  "...BBBYYCCCCYYBBB...",
  "..BBRRRRRRRRRRRRBB..",
  "..BBRRrrrrrrrrRRRBB.",
  "BBRRRrrrrrrrrRRRBB..",
  "BRRRRrrrrrrrrRRRBB..",
  "BRRRRrrrrrrrrRRRBB..",
  ".BBRRRrrrrrrrrRRBB..",
  "..BBRRrrrrrrrrRBB...",
  "...BBRRRRRRRRRBB....",
  ".....BBCCCCCCBB.....",
  "....BBCC....CCBB....",
  "...BBCC......DDBB...",
  "...DDD........DDD...",
  "...DDD..............",
  "....................",
  "...................."
];

const HERO_PALETTES = {
  1: { B: "#0f172a", C: "#38bdf8", W: "#e0f2fe", Y: "#facc15", R: "#dc2626", r: "#ef4444", D: "#475569" },
  2: { B: "#422006", C: "#facc15", W: "#fef9c3", Y: "#ffffff", R: "#b91c1c", r: "#ef4444", D: "#92400e" },
  3: { B: "#3b0764", C: "#f0abfc", W: "#ffffff", Y: "#38bdf8", R: "#be123c", r: "#fb7185", D: "#facc15" }
};

export const HERO_SPRITES = {
  1: [buildPixelSprite(HERO_BACK_A, HERO_PALETTES[1], 3), buildPixelSprite(HERO_BACK_B, HERO_PALETTES[1], 3)],
  2: [buildPixelSprite(HERO_BACK_A, HERO_PALETTES[2], 3), buildPixelSprite(HERO_BACK_B, HERO_PALETTES[2], 3)],
  3: [buildPixelSprite(HERO_BACK_A, HERO_PALETTES[3], 3), buildPixelSprite(HERO_BACK_B, HERO_PALETTES[3], 3)]
};

// 雑魚モンスター4種（16×16高精細ドット絵）
export const ENEMY_SPRITES = {
  slime: buildPixelSprite([
    ".......KK.......",
    "......KGGK......",
    ".....KGGGGK.....",
    "....KGGWWGGK....",
    "...KGGWWWWGGK...",
    "..KGGGGGGGGGGK..",
    ".KGGGGGGGGGGGGK.",
    ".KGGGKGGGGKGGGK.",
    "KGGGGKGGGGKGGGGK",
    "KGGGGGGGGGGGGGGK",
    "KGGGGKGGGGKGGGGK",
    ".KGGGGKKKKGGGGK.",
    ".KggggggggggggK.",
    "..KggggggggggK..",
    "...KKKKKKKKKK...",
    "................"
  ], { G: "#22c55e", g: "#15803d", W: "#dcfce7", K: "#052e16" }, 4),
  goblin: buildPixelSprite([
    ".KK..........KK.",
    ".KGGK.KKKK.KGGK.",
    "..KGGKGGGGKGGK..",
    "...KGGGGGGGGK...",
    "...KGRKGGKRGK...",
    "...KGGGGGGGGK...",
    "....KGWWWWGK....",
    "..KKBBBBBBBBKK..",
    ".KBBBBYYYYBBBBK.",
    ".KBBBBBBBBBBBBK.",
    "..KKBBBBBBBBKK..",
    "....KGGKKGGK....",
    "...KDDK..KDDK...",
    "...KKK....KKK...",
    "................",
    "................"
  ], { G: "#84cc16", R: "#ef4444", K: "#09090b", W: "#fef9c3", B: "#78350f", Y: "#facc15", D: "#3f3f46" }, 4),
  skeleton: buildPixelSprite([
    "....KKKKKKKK....",
    "...KWWWWWWWWK...",
    "..KWWWWWWWWWWK..",
    "..KWWPPWWPPWWK..",
    "..KWWPPWWPPWWK..",
    "...KWWWKWWWWK...",
    "....KWWWWWWK....",
    ".KKPPWWWWWWPPKK.",
    "KPPPKW.WW.WKPPPK",
    "KPP.KWWWWWWK.PPK",
    ".KK..KWWWWK..KK.",
    "....KWWKKWWK....",
    "...KWWK..KWWK...",
    "...KKK....KKK...",
    "................",
    "................"
  ], { W: "#f8fafc", K: "#0f172a", P: "#a855f7" }, 4),
  dragon: buildPixelSprite([
    ".YY..........YY.",
    ".KYYK..KK..KYYK.",
    "..KRRKOOOO.KRRK.",
    "..KRRRRRRRRRRK..",
    "..KRRRYKRKYRRK..",
    "...KRRRRRRRRK...",
    ".KKRRRYYYYRRRKK.",
    "KRRRRRYYYYRRRRRK",
    "KRRRKKRRRRKKRRRK",
    "KRRK.KRRRRK.KRRK",
    ".KK..KYYYYK..KK.",
    "....KYYKKYYK....",
    "...KKK....KKK...",
    "................",
    "................",
    "................"
  ], { R: "#ef4444", O: "#f97316", Y: "#facc15", K: "#09090b" }, 4)
};

// 巨大魔王（24×24）
const MAOU_GRID = [
  "..YY................YY..",
  "..YYY..............YYY..",
  "...YYY....KKKK....YYY...",
  "....YYY.KKPPPPKK.YYY....",
  ".....YYKPPPPPPPPKYY.....",
  "......KPPPPPPPPPPK......",
  ".....KPPPPPPPPPPPPK.....",
  ".....KPPPRRPPPRRPPK.....",
  ".....KPPPRRPPPRRPPK.....",
  "......KPPPPPPPPPPK......",
  ".......KPPWWWWPPK.......",
  "...RRRRKPPPPPPPPKRRRR...",
  "..RRRRRKPPPYYPPPKRRRRR..",
  ".RRRRRRKPPPYYPPPKRRRRRR.",
  "RRRRRRRKPPPPPPPPKRRRRRRR",
  "RRRRRRRKPPPPPPPPKRRRRRRR",
  "RRRRRR.KPPPPPPPPK.RRRRRR",
  "RRRRR..KPPPPPPPPK..RRRRR",
  "RRRR...KPPP..PPPK...RRRR",
  "RRR....KPPP..PPPK....RRR",
  ".......KPPP..PPPK.......",
  "......KYYYY..YYYYK......",
  ".......KKKK..KKKK.......",
  "........................"
];

export const SPRITE_MAOU = buildPixelSprite(MAOU_GRID, {
  Y: "#facc15", P: "#4c1d95", R: "#dc2626", W: "#f8fafc", K: "#090412"
}, 4);

// 実機パチスロ風 SVGベクター図柄（8種・絵文字不使用）
export const REEL_SVGS = {
  R7: `<svg viewBox="0 0 80 44" class="w-full h-full max-h-[34px]"><defs><linearGradient id="gR7" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="28%" stop-color="#ff2a55"/><stop offset="100%" stop-color="#88001b"/></linearGradient></defs><path d="M16,4 L66,4 L60,13 L36,40 L22,40 L45,14 L14,14 Z" fill="url(#gR7)" stroke="#fde047" stroke-width="2.8" stroke-linejoin="round"/></svg>`,
  RB7: `<svg viewBox="0 0 80 44" class="w-full h-full max-h-[34px]"><defs><linearGradient id="gRb7" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff2a55"/><stop offset="33%" stop-color="#facc15"/><stop offset="66%" stop-color="#34d399"/><stop offset="100%" stop-color="#c084fc"/></linearGradient></defs><path d="M16,4 L66,4 L60,13 L36,40 L22,40 L45,14 L14,14 Z" fill="url(#gRb7)" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/></svg>`,
  GOD: `<svg viewBox="0 0 84 44" class="w-full h-full max-h-[34px]"><defs><linearGradient id="gGod" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#eab308"/><stop offset="100%" stop-color="#854d0e"/></linearGradient></defs><rect x="6" y="5" width="72" height="34" rx="6" fill="#09090b" stroke="url(#gGod)" stroke-width="2.8"/><text x="42" y="29" text-anchor="middle" font-family="Black Ops One, sans-serif" font-size="20" fill="url(#gGod)">GOD</text></svg>`,
  CH: `<svg viewBox="0 0 80 44" class="w-full h-full max-h-[34px]"><path d="M40,5 Q28,14 26,25 M40,5 Q52,14 54,25" stroke="#4ade80" stroke-width="3" fill="none"/><circle cx="26" cy="29" r="10.5" fill="#e11d48" stroke="#fda4af" stroke-width="2"/><circle cx="54" cy="29" r="10.5" fill="#e11d48" stroke="#fda4af" stroke-width="2"/><circle cx="22" cy="25" r="2.5" fill="#ffffff" opacity="0.88"/><circle cx="50" cy="25" r="2.5" fill="#ffffff" opacity="0.88"/></svg>`,
  WM: `<svg viewBox="0 0 80 44" class="w-full h-full max-h-[34px]"><circle cx="40" cy="22" r="17" fill="#16a34a" stroke="#86efac" stroke-width="2.4"/><path d="M31,7 Q36,22 31,37 M40,5 L40,39 M49,7 Q44,22 49,37" stroke="#052e16" stroke-width="3" fill="none"/></svg>`,
  BL: `<svg viewBox="0 0 80 44" class="w-full h-full max-h-[34px]"><defs><linearGradient id="gBel" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="60%" stop-color="#eab308"/><stop offset="100%" stop-color="#a16207"/></linearGradient></defs><path d="M40,5 C27,5 23,16 21,31 L59,31 C57,16 53,5 40,5 Z" fill="url(#gBel)" stroke="#ffffff" stroke-width="1.8"/><circle cx="40" cy="36" r="4.5" fill="#ca8a04" stroke="#fef08a" stroke-width="1.5"/></svg>`,
  BAR: `<svg viewBox="0 0 84 44" class="w-full h-full max-h-[34px]"><rect x="8" y="9" width="68" height="26" rx="5" fill="#18181b" stroke="#e4e4e7" stroke-width="2.4"/><text x="42" y="28" text-anchor="middle" font-family="Black Ops One, sans-serif" font-size="17" fill="#f4f4f5">BAR</text></svg>`,
  RP: `<svg viewBox="0 0 80 44" class="w-full h-full max-h-[34px]"><defs><linearGradient id="gRep" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#67e8f9"/><stop offset="100%" stop-color="#0284c7"/></linearGradient></defs><circle cx="40" cy="22" r="16" fill="#082f49" stroke="url(#gRep)" stroke-width="2.8"/><path d="M31,18 A9,9 0 1,1 32,27 M28,14 L31,19 L36,16" fill="none" stroke="#e0f2fe" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};
