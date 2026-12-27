/* The sound of the story, made in the browser from noise and tones, so there is nothing to download.
   It is silent until the visitor asks for it. story.js calls play() once a frame with what is happening. */
const makeSound = () => {
  let ctx, out, wet, noise, siren, on = false, last = null, stepAt = 0, stepTime = 0, beatAt = 0, moved = 0;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = 0;
    const press = ctx.createDynamicsCompressor(); press.threshold.value = -16; out.connect(press).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    /* a small room */
    const len = ctx.sampleRate * 1.6, tail = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const t = tail.getChannelData(c); for (let i = 0; i < len; i++) t[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const room = ctx.createConvolver(); room.buffer = tail; wet = ctx.createGain(); wet.gain.value = .35; wet.connect(room).connect(out);
    /* the alarm: two soft voices that rise and fall together, and a low hum under them */
    const gain = ctx.createGain(), soft = ctx.createBiquadFilter(), hum = ctx.createGain(), dark = ctx.createBiquadFilter(), voice = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
    gain.gain.value = hum.gain.value = 0; soft.type = dark.type = 'lowpass'; soft.frequency.value = 700; soft.Q.value = .4; dark.frequency.value = 260;
    siren = { gain, soft, hum, a: voice('triangle', 440, soft), b: voice('sawtooth', 443, soft) }; voice('sawtooth', 73.4, dark); voice('sawtooth', 110.6, dark);
    soft.connect(gain); dark.connect(hum); gain.connect(out); gain.connect(wet); hum.connect(out);
  }

  /* one burst of filtered noise */
  function hiss(f, q, vol, time, { pan = 0, type = 'bandpass', to = f, attack = .001, echo = 0 } = {}) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
    s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + time);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + time); p.pan.value = pan;
    s.connect(b).connect(g).connect(p).connect(out); if (echo) p.connect(wet); s.start(t, Math.random() * .5, time + .05);
  }
  /* one tone */
  function tone(f, vol, time, { to = f, type = 'sine', attack = .004, wait = 0, echo = 0 } = {}) {
    const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + Math.min(time, .25));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + time);
    o.connect(g).connect(out); if (echo) g.connect(wet); o.start(t); o.stop(t + time + .05);
  }
  const kinds = {
    page: () => { hiss(500, .7, .10, .4, { to: 1600, attack: .2 }); setTimeout(() => on && (tone(150, .2, .3, { to: 60 }), hiss(700, .6, .12, .16, { type: 'lowpass', echo: 1 })), 330); },
    lamp: () => { hiss(1500, 3, .22, .05, { echo: 1 }); tone(190, .07, .25, { to: 120, type: 'triangle' }); },
    gate: () => { tone(170, .22, .32, { to: 70, type: 'triangle', echo: 1 }); hiss(1900, 1.2, .14, .14, { echo: 1 }); tone(620, .025, .5, { type: 'square' }); },
    stamp: () => { tone(130, .24, .22, { to: 58 }); hiss(420, .8, .18, .09, { type: 'lowpass', echo: 1 }); },
    shut: () => { tone(230, .15, .2, { to: 95, type: 'triangle' }); hiss(2300, 1.4, .10, .09, { echo: 1 }); },
    glass: () => { [2093, 3136, 4699, 6271].forEach((f, i) => tone(f, .06 / (i + 1), 1.1 - i * .2, { attack: .001, echo: 1 })); tone(210, .16, .16, { to: 100 }); },
    card: () => hiss(3200, .8, .05, .35, { to: 1500, attack: .12 }),
    calm: () => [261.6, 392, 493.9, 587.3, 784].forEach((f, i) => tone(f, .06 / (1 + i * .25), 6.5, { attack: 1.3, wait: .35 + i * .16, echo: 1 }))
  };

  /* s: d how far the bug has run, x where it is across the screen (-1 to 1), alarm and pulse 0 to 1, fear, hidden, and the events that were passed */
  function play(s) {
    if (!on || !ctx || ctx.state !== 'running') { last = s.d; return; }
    const t = ctx.currentTime, gone = last === null ? 0 : Math.abs(s.d - last); last = s.d;
    if (gone > .002) moved = t;
    /* feet: one tap for every bit of ground, lighter and quicker when it runs */
    stepAt += gone;
    if (!s.caught && stepAt > .24 && t - stepTime > .034) {
      const fast = clamp(gone * 2.2); stepAt = 0; stepTime = t;
      hiss(2100 + Math.random() * 1500 + fast * 700, 2, (.42 + .34 * fast) * (s.hidden ? .45 : 1) * (.7 + Math.random() * .3), .028, { pan: clamp(s.x, -1, 1) * .6 });
    }
    /* heart: only while it hides, or when somebody stands over it */
    const every = s.hidden ? .82 : .5;
    if (s.fear > .5 && (s.hidden || s.alarm > .95) && t - beatAt > every) { beatAt = t; const v = s.hidden ? .30 : .16; tone(92, v, .16, { to: 56 }); tone(80, v * .7, .18, { to: 50, wait: .17 }); }
    s.events.forEach(k => kinds[k]());
    /* the alarm grows, sinks back while the reader rests, and ends at once when the bug is caught */
    const loud = s.alarm * s.alarm * (t - moved < 3.5 ? 1 : .3), ease = s.caught ? .10 : .22;
    siren.gain.gain.setTargetAtTime(s.caught ? 0 : clamp((loud - .12) / .88) * .062, t, ease); siren.hum.gain.setTargetAtTime(s.caught ? 0 : loud * .055, t, ease);
    const f = 392 + 196 * s.pulse; siren.a.frequency.setTargetAtTime(f, t, .03); siren.b.frequency.setTargetAtTime(f * 1.006, t, .03); siren.soft.frequency.setTargetAtTime(500 + 1300 * s.alarm, t, .1);
  }

  return {
    play,
    get on() { return on; },
    async turn(want) {
      if (want && !ctx) build();
      on = want;
      if (want) { await ctx.resume(); last = null; moved = ctx.currentTime; out.gain.setTargetAtTime(.9, ctx.currentTime, .12); hiss(2600, 2, .6, .03); }
      else if (ctx) { out.gain.setTargetAtTime(0, ctx.currentTime, .05); setTimeout(() => on || ctx.suspend(), 350); }
    },
    rest(hidden) { if (ctx && on) hidden ? ctx.suspend() : ctx.resume(); },
    get level() { return siren ? siren.gain.gain.value : 0; }
  };
};
