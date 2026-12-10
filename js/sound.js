// =========================================================================
// Web Audio API 完全合成サウンドエンジン（DynamicsCompressorNode・BGM/SE分離・ダッキング）
// ＆ Vibration API
// =========================================================================

import { saveData, runtime } from "./state.js?v=48";

const BGM_BASE_GAIN = 0.22;
const SE_BASE_GAIN = 0.78;

export function vibrate(pattern) {
  if (!runtime.vibEnabled) return;
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) {}
}

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.comp = null;
    this.bgmGain = null;
    this.seGain = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmMode = null;
    this.bgmStep = 0;
    this.bgmBuffers = {};
    this.bgmSource = null;
  }

  init() {
    try {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.value = -16;
      this.comp.knee.value = 18;
      this.comp.ratio.value = 6;
      this.comp.attack.value = 0.003;
      this.comp.release.value = 0.12;
      this.comp.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.muted ? 0 : BGM_BASE_GAIN;
      this.bgmGain.connect(this.comp);

      this.seGain = this.ctx.createGain();
      this.seGain.gain.value = this.muted ? 0 : SE_BASE_GAIN;
      this.seGain.connect(this.comp);

      // バックグラウンド（タブ・アプリ切替、画面ロック）では音を止め、戻ったら続きから再開する
      document.addEventListener("visibilitychange", () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this._hiddenSuspended = true;
          this.ctx.suspend().catch(() => {});
        } else if (this._hiddenSuspended) {
          this._hiddenSuspended = false;
          this.ctx.resume().catch(() => {});
        }
      });
    } catch (e) {}
  }

  setMuted(m) {
    this.muted = m;
    try {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.seGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(m ? 0 : BGM_BASE_GAIN, now);
      this.seGain.gain.setValueAtTime(m ? 0 : SE_BASE_GAIN, now);
    } catch (e) {}
  }

  // 強SE鳴動時にBGM音量を一瞬下げて復帰させるダッキング処理
  duckBgm(depth = 0.03, holdSec = 0.24, releaseSec = 0.22) {
    try {
      if (!this.ctx || !this.bgmGain || this.muted) return;
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(Math.max(0.001, this.bgmGain.gain.value), now);
      this.bgmGain.gain.linearRampToValueAtTime(depth, now + 0.015);
      this.bgmGain.gain.setValueAtTime(depth, now + 0.015 + holdSec);
      this.bgmGain.gain.linearRampToValueAtTime(BGM_BASE_GAIN, now + 0.015 + holdSec + releaseSec);
    } catch (e) {}
  }

  silenceBgm(dur = 0.30) {
    try {
      if (!this.ctx || !this.bgmGain || this.muted) return;
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(0.0001, now);
      this.bgmGain.gain.setValueAtTime(BGM_BASE_GAIN, now + dur);
    } catch (e) {}
  }

  // 実音源BGM（assets/bgm_*.mp3）を優先し、読み込めない場合は合成BGMへフォールバック
  preloadBgm() {
    try {
      this.init();
      if (!this.ctx) return;
      this.loadBgmBuffer("normal");
      this.loadBgmBuffer("super");
    } catch (e) {}
  }

  async loadBgmBuffer(mode) {
    const key = mode === "super" ? "super" : "normal";
    if (this.bgmBuffers[key]) return this.bgmBuffers[key];
    if (!this.ctx) return null;
    try {
      const res = await fetch(`assets/bgm_${key}.mp3?v=30`);
      if (!res.ok) return null;
      const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
      this.bgmBuffers[key] = buf;
      return buf;
    } catch (e) {
      return null;
    }
  }

  startBgm(mode) {
    if (this.bgmMode === mode && (this.bgmTimer || this.bgmSource || this._bgmLoading === mode)) return;
    // 実音源が同じファイル（normal/specialは同一曲）の場合は再生を継続し、頭出しし直さない
    const key = mode === "super" ? "super" : "normal";
    if (this.bgmSource && this._bgmKey === key) { this.bgmMode = mode; return; }
    this.stopBgm();
    this.bgmMode = mode;
    this.bgmStep = 0;
    const gen = (this._bgmGen = (this._bgmGen || 0) + 1);
    this._bgmLoading = mode;
    this.loadBgmBuffer(mode).then((buf) => {
      if (this._bgmGen !== gen || this.bgmMode !== mode) return; // 古い読み込みは破棄（二重再生・取り違え防止）
      this._bgmLoading = null;
      if (buf && this.ctx) {
        try {
          if (this.bgmSource) {
            try { this.bgmSource.stop(); } catch (e) {}
            try { this.bgmSource.disconnect(); } catch (e) {}
            this.bgmSource = null;
          }
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          // MP3のエンコーダパディング（先頭・末尾の無音）をループ点から外し、継ぎ目を無くす
          try {
            const ch0 = buf.getChannelData(0);
            const TH = 0.008;
            let head = 0;
            while (head < ch0.length && Math.abs(ch0[head]) <= TH) head++;
            let tail = ch0.length - 1;
            while (tail > head && Math.abs(ch0[tail]) <= TH) tail--;
            if (tail - head > buf.sampleRate) {
              src.loopStart = head / buf.sampleRate;
              src.loopEnd = (tail + 1) / buf.sampleRate;
            }
          } catch (e) {}
          src.connect(this.bgmGain);
          src.start();
          this.bgmSource = src;
          this._bgmKey = key;
          return;
        } catch (e) {}
      }
      this.startSynthBgm(mode);
    });
  }

  startSynthBgm(mode) {
    if (this.bgmMode !== mode) return;
    const bpm = mode === "super" ? 182 : mode === "special" ? 166 : 150;
    const stepMs = (60 / bpm / 2) * 1000;
    const patterns = {
      normal: [220, 261.6, 293.7, 329.6, 392, 329.6, 293.7, 261.6],
      special: [329.6, 392, 440, 523.3, 587.3, 523.3, 440, 392],
      super: [440, 523.3, 659.3, 784, 880, 784, 659.3, 587.3]
    };
    const notes = patterns[mode] || patterns.normal;
    this.bgmTimer = setInterval(() => {
      try {
        if (!this.ctx || this.muted || this.ctx.state !== "running") return;
        const now = this.ctx.currentTime;
        const f = notes[this.bgmStep % notes.length];

        // リードシンセ
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = mode === "super" ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g).connect(this.bgmGain);
        osc.start(now);
        osc.stop(now + 0.12);

        // ベース（偶数ステップ）
        if (this.bgmStep % 2 === 0) {
          const k = this.ctx.createOscillator();
          const kg = this.ctx.createGain();
          k.type = "sine";
          k.frequency.setValueAtTime(132, now);
          k.frequency.exponentialRampToValueAtTime(42, now + 0.08);
          kg.gain.setValueAtTime(0.48, now);
          kg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          k.connect(kg).connect(this.bgmGain);
          k.start(now);
          k.stop(now + 0.1);
        }
        this.bgmStep++;
      } catch (e) {}
    }, stepMs);
  }

  stopBgm() {
    this._bgmGen = (this._bgmGen || 0) + 1;
    this._bgmLoading = null;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmSource) {
      try { this.bgmSource.stop(); } catch (e) {}
      try { this.bgmSource.disconnect(); } catch (e) {}
      this.bgmSource = null;
    }
    this.bgmMode = null;
    this._bgmKey = null;
  }

  playAttack(step = 0) {
    try {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const m = Math.pow(2, Math.min(step || 0, 16) / 12);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340 * m, now);
      osc.frequency.exponentialRampToValueAtTime(105 * m, now + 0.032);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc.connect(g).connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.042);
    } catch (e) {}
  }

  playDigitUp() {
    try {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(1980, now + 0.14);
      g.gain.setValueAtTime(0.10, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g).connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.2);
      [1318.5, 1760, 2349.3].forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const gg = this.ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(f, now + 0.05 + i * 0.045);
        gg.gain.setValueAtTime(0.14, now + 0.05 + i * 0.045);
        gg.gain.exponentialRampToValueAtTime(0.001, now + 0.3 + i * 0.045);
        o.connect(gg).connect(this.seGain);
        o.start(now + 0.05 + i * 0.045);
        o.stop(now + 0.36 + i * 0.045);
      });
    } catch (e) {}
  }

  playLevelUp() {
    try {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [587.3, 880, 1174.6].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.024);
        g.gain.setValueAtTime(0.12, now + i * 0.024);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.024 + 0.068);
        osc.connect(g).connect(this.seGain);
        osc.start(now + i * 0.024);
        osc.stop(now + i * 0.024 + 0.075);
      });
    } catch (e) {}
  }

  playRare() {
    try {
      if (!this.ctx || this.muted) return;
      this.duckBgm(0.07, 0.14, 0.18);
      const now = this.ctx.currentTime;
      [700, 1050, 1400].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, now + i * 0.028);
        g.gain.setValueAtTime(0.24, now + i * 0.028);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.028 + 0.22);
        osc.connect(g).connect(this.seGain);
        osc.start(now + i * 0.028);
        osc.stop(now + i * 0.028 + 0.24);
      });
    } catch (e) {}
  }

  playKyuin(count = 1, styleOverride = null) {
    try {
      if (!this.ctx || this.muted) return;
      const style = styleOverride || saveData.custom.se;
      const now = this.ctx.currentTime;

      if (style === "siren") {
        this.duckBgm(0.02, 0.50, 0.25);
        for (let s = 0; s < 2; s++) {
          const t = now + s * 0.28;
          [0, 14].forEach(detune => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(620 + detune, t);
            osc.frequency.exponentialRampToValueAtTime(1650 + detune, t + 0.14);
            osc.frequency.exponentialRampToValueAtTime(680 + detune, t + 0.26);
            g.gain.setValueAtTime(0.24, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
            osc.connect(g).connect(this.seGain);
            osc.start(t);
            osc.stop(t + 0.28);
          });
        }
        return;
      }

      const times = style === "triple" ? Math.max(3, count) : count;
      this.duckBgm(0.025, 0.18 + times * 0.14 + (times >= 2 ? 0.85 : 0), 0.24);
      let cursor = now;
      for (let i = 0; i < times; i++) {
        const t = cursor;
        cursor += 0.17 * Math.pow(0.8, i);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(700 + i * 260, t);
        osc.frequency.exponentialRampToValueAtTime(2650 + i * 300, t + 0.11);
        g.gain.setValueAtTime(0.48, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g).connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.26);
      }
      // 2連以上は最後に長い「キュイーーーン!!」で締める
      if (times >= 2) {
        const t = cursor + 0.02;
        [0, 9].forEach(detune => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          const lfo = this.ctx.createOscillator();
          const lfoGain = this.ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(980 + detune, t);
          osc.frequency.exponentialRampToValueAtTime(3550 + detune, t + 0.52);
          lfo.frequency.setValueAtTime(26, t);
          lfoGain.gain.setValueAtTime(90, t);
          lfo.connect(lfoGain).connect(osc.frequency);
          g.gain.setValueAtTime(0.001, t);
          g.gain.exponentialRampToValueAtTime(0.30, t + 0.14);
          g.gain.setValueAtTime(0.30, t + 0.52);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
          osc.connect(g).connect(this.seGain);
          osc.start(t);
          lfo.start(t);
          osc.stop(t + 0.95);
          lfo.stop(t + 0.95);
        });
      }
    } catch (e) {}
  }

  playIssen(combo) {
    try {
      if (!this.ctx || this.muted) return;
      this.duckBgm(0.05, 0.08, 0.12);
      const now = this.ctx.currentTime;
      const freq = 440 * Math.pow(2, Math.min(combo, 24) / 12);
      // 半音階上昇シンセ
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g).connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.16);

      // 重低音キック
      const k = this.ctx.createOscillator();
      const kg = this.ctx.createGain();
      k.type = "sine";
      k.frequency.setValueAtTime(165, now);
      k.frequency.exponentialRampToValueAtTime(38, now + 0.08);
      kg.gain.setValueAtTime(0.62, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      k.connect(kg).connect(this.seGain);
      k.start(now);
      k.stop(now + 0.11);
    } catch (e) {}
  }

  playPuchun() {
    try {
      if (!this.ctx || this.muted) return;
      this.stopBgm();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.08);
      g.gain.setValueAtTime(0.88, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g).connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }

  playGodImpact() {
    try {
      if (!this.ctx || this.muted) return;
      this.duckBgm(0.015, 0.65, 0.35);
      const now = this.ctx.currentTime;
      [55, 110, 164.8, 220, 329.6].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? "sine" : "sawtooth";
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(idx === 0 ? 0.68 : 0.2, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
        osc.connect(g).connect(this.seGain);
        osc.start(now);
        osc.stop(now + 0.96);
      });
    } catch (e) {}
  }

  playKakutei() {
    try {
      if (!this.ctx || this.muted) return;
      this.duckBgm(0.02, 1.05, 0.35);
      const now = this.ctx.currentTime;
      // パ・パ・パと3連スタッブ
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const t = now + i * 0.095;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
        osc.connect(g).connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.09);
      });
      // パーン!! とコード全開
      const chordT = now + 0.30;
      [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx < 3 ? "sawtooth" : "square";
        osc.frequency.setValueAtTime(f, chordT);
        g.gain.setValueAtTime(0.001, chordT);
        g.gain.exponentialRampToValueAtTime(idx < 3 ? 0.16 : 0.11, chordT + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, chordT + 0.78);
        osc.connect(g).connect(this.seGain);
        osc.start(chordT);
        osc.stop(chordT + 0.8);
      });
      // キラキラ高音アルペジオ
      [1046.5, 1318.5, 1568.0, 2093.0].forEach((f, i) => {
        const t = chordT + 0.04 + i * 0.07;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(g).connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.32);
      });
    } catch (e) {}
  }

  playFanfare() {
    try {
      if (!this.ctx || this.muted) return;
      this.duckBgm(0.08, 0.22, 0.20);
      const now = this.ctx.currentTime;
      [523.3, 659.3, 784, 1046.5].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + i * 0.065);
        g.gain.setValueAtTime(0.3, now + i * 0.065);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.28);
        osc.connect(g).connect(this.seGain);
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 0.3);
      });
    } catch (e) {}
  }
}

export const sound = new SoundEngine();
