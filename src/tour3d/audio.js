// Procedural Web Audio API soundscape: soft mountain breeze, distant river/waterfall murmur
// & sparse Northern Song pentatonic guqin-inspired plucks (user-toggled, muted by default)
(function (global) {
  'use strict';

  function createSoundscape() {
    let ctx = null;
    let master = null;
    let noteTimer = null;
    let enabled = false;

    // Traditional Chinese pentatonic scale (宫商角徵羽 — D major pentatonic)
    const FREQS = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99, 440.0];

    function pluckGuqin() {
      if (!ctx || !enabled) return;
      const now = ctx.currentTime;
      const freq = FREQS[Math.floor(Math.random() * FREQS.length)];
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      // Subtle silk-string pitch slide (吟揉余韵)
      osc.frequency.exponentialRampToValueAtTime(freq * 1.003, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.95);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 3.8, now);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.2, now + 2.8);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(master);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 3.6);
      osc2.stop(now + 3.6);

      // Schedule next sparse poetic note
      noteTimer = setTimeout(pluckGuqin, 2600 + Math.random() * 4400);
    }

    function initAudio() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      // Filtered pink-ish breeze & distant waterfall bed
      const bufLen = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufLen; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.02) * 0.55;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 460;

      const nGain = ctx.createGain();
      nGain.gain.value = 0.24;

      noise.connect(lpf);
      lpf.connect(nGain);
      nGain.connect(master);
      noise.start();
      return true;
    }

    document.addEventListener('visibilitychange', () => {
      if (!ctx || !enabled) return;
      if (document.hidden) {
        clearTimeout(noteTimer);
        noteTimer = null;
        ctx.suspend();
      } else {
        ctx.resume();
        if (!noteTimer) noteTimer = setTimeout(pluckGuqin, 700);
      }
    });

    function toggle() {
      if (!ctx && !initAudio()) return false;
      if (ctx.state === 'suspended') ctx.resume();
      enabled = !enabled;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(enabled ? 0.65 : 0.0001, now, 0.35);
      if (enabled) {
        if (!noteTimer) noteTimer = setTimeout(pluckGuqin, 700);
      } else if (noteTimer) {
        clearTimeout(noteTimer);
        noteTimer = null;
      }
      return enabled;
    }

    return {
      toggle,
      isEnabled: () => enabled,
    };
  }

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.audio = { createSoundscape };
})(window);
