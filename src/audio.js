// All sound, made with Web Audio: a music box for the carols, snowy effects and quiet background music.

const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Builds the instruments on any audio context (an offline one works too, for checking levels).
export function makeInstruments(ctx) {
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -14;
  out.ratio.value = 5;
  const master = ctx.createGain();
  master.gain.value = 0.8;
  out.connect(master).connect(ctx.destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const noiseData = noise.getChannelData(0);
  for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1;

  // A small echoing square: noise that dies away, used as a reverb.
  const room = ctx.createConvolver();
  const tail = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.8), ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = tail.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.2;
  }
  room.buffer = tail;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  room.connect(wet).connect(out);

  const music = ctx.createGain(); // the background music's own volume, turned down during chains
  music.connect(out);
  music.connect(room);

  // One decaying tone. `to` is where it goes; everything but the lowest thuds also gets the reverb.
  function tone(at, pitch, { type = 'sine', gain = 0.2, attack = 0.004, decay = 1, bend = 0, to = null } = {}) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(pitch, at);
    if (bend) osc.frequency.exponentialRampToValueAtTime(pitch * bend, at + decay);
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(gain, at + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    osc.connect(amp);
    if (to) amp.connect(to);
    else { amp.connect(out); amp.connect(room); }
    osc.start(at);
    osc.stop(at + attack + decay + 0.05);
  }

  function hiss(at, { from, until, q = 1, gain = 0.3, attack = 0.005, decay = 0.15, type = 'bandpass' }) {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(until, at + attack + decay);
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(gain, at + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    source.connect(filter).connect(amp).connect(out);
    source.start(at, Math.random() * 0.5);
    source.stop(at + attack + decay + 0.05);
  }

  // A music-box note: a clear tone with two quick, bright overtones.
  function bell(at, midi, gain = 0.24, to = null) {
    const f = frequency(midi);
    tone(at, f, { gain, decay: 1.5, to });
    tone(at, f * 2, { gain: gain * 0.35, decay: 0.8, to });
    tone(at, f * 5.4, { gain: gain * 0.1, decay: 0.18, to });
  }

  function chord(at, root, minor, gain = 0.09, to = null) {
    tone(at, frequency(root - 12), { type: 'triangle', gain: gain * 1.8, decay: 1.1, to });
    for (const step of [0, minor ? 3 : 4, 7, 12]) tone(at, frequency(root + step), { type: 'triangle', gain, attack: 0.02, decay: 1.2, to });
  }

  return {
    music, bell,

    whoosh(at) {
      hiss(at, { from: 500, until: 2400, q: 0.8, gain: 0.5, attack: 0.05, decay: 0.18 });
    },
    // A snowball landing on a coat.
    splat(at, gain = 0.5) {
      hiss(at, { from: 1800, until: 350, q: 0.7, gain, decay: 0.11 });
      tone(at, 170, { gain: gain * 0.5, decay: 0.09, bend: 0.5, to: out });
    },
    // The snowman going to pieces.
    crunch(at) {
      hiss(at, { from: 900, until: 200, q: 0.6, gain: 0.7, decay: 0.32 });
      hiss(at + 0.03, { from: 4200, until: 1500, q: 1.5, gain: 0.22, decay: 0.25 });
      tone(at, 110, { gain: 0.45, decay: 0.24, bend: 0.4, to: out });
      [79, 84, 88].forEach((midi, i) => bell(at + 0.05 + i * 0.045, midi, 0.09));
    },
    // Packing snow into a snowman, or lifting it up again.
    pat(at, up = false) {
      for (let i = 0; i < 2; i++) hiss(at + i * 0.07, { from: up ? 700 : 1300, until: up ? 1500 : 500, q: 1, gain: 0.32, decay: 0.05 });
      tone(at + 0.07, up ? 300 : 210, { gain: 0.2, decay: 0.08, bend: up ? 1.4 : 0.7, to: out });
    },
    click(at) {
      tone(at, 880, { gain: 0.09, decay: 0.05, to: out });
      tone(at + 0.03, 1320, { gain: 0.07, decay: 0.06, to: out });
    },
    // "Hmph": a short low grumble that drops.
    humph(at) {
      for (const [when, pitch] of [[0, 196], [0.2, 147]]) {
        tone(at + when, pitch, { type: 'triangle', gain: 0.28, attack: 0.03, decay: 0.24, bend: 0.84 });
        tone(at + when, pitch * 2, { type: 'sine', gain: 0.07, attack: 0.03, decay: 0.2, bend: 0.84 });
      }
    },
    // The clock tower: a low bell with a long, slightly sour ring.
    gong(at) {
      for (const [ratio, gain, decay] of [[1, 0.3, 2.6], [2.02, 0.16, 1.8], [2.76, 0.1, 1.1], [4.1, 0.05, 0.6]]) {
        tone(at, 131 * ratio, { gain, decay });
      }
    },
    // Something loose in a box, and then the lid.
    rattle(at) {
      for (let i = 0; i < 5; i++) {
        hiss(at + i * 0.06, { from: 1500 + (i % 2) * 700, until: 900, q: 3, gain: 0.3, attack: 0.003, decay: 0.03 });
      }
      tone(at + 0.33, 340, { gain: 0.2, decay: 0.12, bend: 2.2 });
    },
    // Sleigh bells, coming and going.
    sleighBells(at) {
      for (let i = 0; i < 16; i++) {
        const swell = Math.sin((Math.PI * (i + 0.5)) / 16);
        const when = at + i * 0.2;
        for (const pitch of [2960, 3520, 4186]) tone(when, pitch, { gain: 0.06 * swell, decay: 0.1 });
      }
    },
    // "Mrow": a reedy tone that rises and falls, opening like a mouth.
    meow(at) {
      const osc = ctx.createOscillator();
      const mouth = ctx.createBiquadFilter();
      const amp = ctx.createGain();
      const high = 0.92 + Math.random() * 0.2;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(430 * high, at);
      osc.frequency.linearRampToValueAtTime(690 * high, at + 0.14);
      osc.frequency.linearRampToValueAtTime(400 * high, at + 0.5);
      mouth.type = 'bandpass';
      mouth.Q.value = 2.2;
      mouth.frequency.setValueAtTime(700, at);
      mouth.frequency.linearRampToValueAtTime(1900, at + 0.18);
      mouth.frequency.linearRampToValueAtTime(800, at + 0.5);
      amp.gain.setValueAtTime(0.0001, at);
      amp.gain.exponentialRampToValueAtTime(0.26, at + 0.07);
      amp.gain.setValueAtTime(0.26, at + 0.24);
      amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.52);
      osc.connect(mouth).connect(amp).connect(out);
      amp.connect(room);
      osc.start(at);
      osc.stop(at + 0.55);
    },
    // Soft puffs of low noise, about 25 a second.
    purr(at) {
      for (let i = 0; i < 34; i++) {
        const swell = Math.sin((i / 34) * Math.PI);
        hiss(at + i * 0.04, { from: 190, until: 120, q: 1.2, gain: 0.2 + 1.5 * swell, attack: 0.008, decay: 0.03 });
      }
    },
    // The whole phrase with its chords. Returns when it ends, and its volume so it can be faded out.
    carol(at, { bpm, notes, chords }) {
      const own = ctx.createGain();
      own.connect(out);
      own.connect(room);
      const beat = 60 / bpm;
      let position = 0;
      for (const [midi, length] of notes) {
        bell(at + position * beat, midi, 0.24, own);
        bell(at + position * beat, midi + 12, 0.07, own);
        position += length;
      }
      for (const [when, root, minor] of chords) chord(at + when * beat, root, minor, 0.09, own);
      return { ends: at + position * beat, volume: own.gain };
    },
    // One bar of background music: a soft chord and a few scattered music-box notes.
    ambience(at, root, minor, seconds) {
      const notes = [0, minor ? 3 : 4, 7, 12];
      for (const step of notes.slice(0, 3)) {
        tone(at, frequency(root + step), { gain: 0.035, attack: seconds * 0.4, decay: seconds * 0.9, to: music });
      }
      for (let i = 0; i < 4; i++) {
        if (Math.random() < 0.35) continue;
        const step = notes[Math.floor(Math.random() * notes.length)];
        bell(at + (i * seconds) / 4, root + 24 + step, 0.045, music);
      }
    },
  };
}

const PROGRESSION = [[48, false], [45, true], [41, false], [43, false], [48, false], [40, true], [41, false], [43, false]];
const BAR = 3.6;

export function createAudio() {
  let ctx = null;
  let play = null;
  let muted = false;
  let nextBar = 0;
  let bar = 0;
  let carol = null; // the last victory carol: when it ends, and its volume

  function apply() {
    if (!ctx) return;
    if (muted || document.hidden) ctx.suspend();
    else ctx.resume();
  }
  document.addEventListener('visibilitychange', apply);

  setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.1;
    if (nextBar < ctx.currentTime + 1) {
      play.ambience(nextBar, ...PROGRESSION[bar % PROGRESSION.length], BAR);
      nextBar += BAR;
      bar++;
    }
  }, 250);

  // Runs a sound now, if sound is on.
  const now = (sound) => (...args) => {
    if (ctx && !muted) return play[sound](ctx.currentTime + 0.01, ...args);
  };

  return {
    // Browsers only allow sound after a click or a tap, so this is called on every one.
    unlock() {
      if (!ctx) {
        try { ctx = new AudioContext(); } catch { return; } // the game works without sound
        play = makeInstruments(ctx);
        nextBar = ctx.currentTime + 0.4;
      }
      apply();
    },
    setMuted(value) {
      muted = value;
      apply();
    },
    // Turns the background music down while a chain plays, so its notes stand out. It comes back up
    // once any carol has finished.
    duck(on) {
      if (!ctx) return;
      const { gain } = play.music;
      gain.cancelScheduledValues(ctx.currentTime);
      if (on) gain.setTargetAtTime(0.12, ctx.currentTime, 0.1);
      else gain.setTargetAtTime(1, Math.max(ctx.currentTime, carol?.ends ?? 0), 1.2);
    },
    note(midi, delay = 0) {
      if (ctx && !muted) play.bell(ctx.currentTime + 0.01 + delay, midi, 0.27);
    },
    whoosh: now('whoosh'),
    splat: now('splat'),
    crunch: now('crunch'),
    pat: now('pat'),
    click: now('click'),
    humph: now('humph'),
    gong: now('gong'),
    rattle: now('rattle'),
    sleighBells(delay) {
      if (ctx && !muted) play.sleighBells(ctx.currentTime + delay);
    },
    meow: now('meow'),
    purr: now('purr'),
    carol(song, delay) {
      if (ctx && !muted) carol = play.carol(ctx.currentTime + delay, song);
    },
    // Fades the carol out before the first hit of a new chain can land.
    endCarol() {
      carol?.volume.setTargetAtTime(0, ctx.currentTime, 0.05);
      carol = null;
    },
  };
}
