let engine;

// The same compressor catches cabin impacts and the launch transient. Dialogue
// plays independently so a nearby impact cannot pump the narrator's level.
function unlock() {
  if (!engine) {
    if (!window.AudioContext) return;
    const ctx = new AudioContext({ latencyHint: "interactive" });
    const mix = ctx.createDynamicsCompressor();
    mix.threshold.value = -13;
    mix.knee.value = 8;
    mix.ratio.value = 5;
    mix.attack.value = 0.004;
    mix.release.value = 0.22;
    const level = ctx.createGain();
    level.gain.value = 0.64;
    mix.connect(level).connect(ctx.destination);
    // Offset each use of one shared buffer to decorrelate the noise bands.
    const noise = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
    engine = { ctx, mix, noise, cues: ctx.createGain(), playing: new Set() };
    engine.cues.connect(mix);
  }
  if (engine.ctx.state === "suspended") engine.ctx.resume().catch(() => {});
  return engine;
}

function fadeCues() {
  if (!engine) return;
  const { ctx, cues, playing, mix } = engine;
  const now = ctx.currentTime;
  cues.gain.setTargetAtTime(0, now, 0.014);
  for (const source of playing) source.stop(now + 0.09);
  engine.cues = ctx.createGain();
  engine.cues.connect(mix);
  engine.playing = new Set();
}

// Sample-accurate scheduling keeps the envelopes independent of frame time.
function voice(
  bus,
  delay,
  length,
  from,
  to,
  strength,
  attack = 0.006,
  type = "sine",
  pan = 0,
  sustain = 0,
) {
  const { ctx, noise, cues, playing } = engine;
  const now = ctx.currentTime + delay;
  const end = now + length;
  const hiss = type === "bandpass" || type === "lowpass";
  const source = hiss ? ctx.createBufferSource() : ctx.createOscillator();
  let pitch = source.frequency;
  const envelope = ctx.createGain();
  if (hiss) {
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = type === "bandpass" ? 0.83 : -2;
    pitch = filter.frequency;
    source.connect(filter).connect(envelope);
  } else {
    source.type = type;
    source.connect(envelope);
  }
  pitch.setValueAtTime(from, now);
  pitch.exponentialRampToValueAtTime(to, end);
  const gain = envelope.gain;
  gain.setValueAtTime(0, now);
  gain.linearRampToValueAtTime(strength, now + attack);
  if (sustain) gain.linearRampToValueAtTime(strength * 0.77, now + sustain);
  gain.exponentialRampToValueAtTime(0.00005, end);
  if (pan) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    envelope.connect(stereo).connect(bus);
  } else envelope.connect(bus);
  if (bus === cues) {
    playing.add(source);
    source.onended = () => playing.delete(source);
  }
  if (hiss) source.start(now, Math.random() * noise.duration);
  else source.start(now);
  source.stop(end + 0.01);
}

export function cue(name) {
  if (name === "stop") {
    fadeCues();
    return;
  }
  const audio = unlock();
  if (!audio) return;
  if (name === "crash") fadeCues();
  const play = (...args) => voice(audio.cues, ...args);
  const chime = (delay, pitch, gain = 0.06, length = 0.75) => {
    play(delay, length, pitch, pitch, gain);
    play(delay, length * 0.55, pitch * 2.01, pitch * 2, gain * 0.17);
  };
  switch (name) {
    case "crash": {
      // Heard through the frame. A sharp strike reaches the cabin before the
      // mount collapses, then the panels tear away and the telemetry cuts.
      play(0, 0.11, 5100, 530, 0.53, 0.001, "bandpass");
      play(0, 0.32, 186, 47, 0.28, 0.002, "triangle");
      play(0.036, 0.81, 89, 29, 0.36, 0.008, "sine", 0, 0.12);
      play(0.024, 0.94, 480, 54, 1.48, 0.005, "lowpass", 0, 0.25);
      // Inharmonic modes of a bending metal skin.
      [273, 481, 1039, 1577].forEach((hz, i) => {
        const side = i % 2 ? 1 : -1;
        play(
          0.01,
          0.7 - 0.09 * i,
          hz,
          hz * 0.79,
          0.098 / (i + 1),
          0.002,
          "sine",
          side * 0.38,
        );
      });
      for (const side of [-1, 1]) {
        play(
          0.055,
          0.72,
          1770,
          130,
          0.42,
          0.014,
          "bandpass",
          side * 0.62,
          0.19,
        );
      }
      for (const t of [0.078, 0.09, 0.136, 0.214, 0.23, 0.32, 0.47]) {
        const pan = Math.random() * 1.6 - 0.8;
        const pitch = 2400 + Math.random() * 2600;
        play(t, 0.14, pitch, 390, 0.27 - t * 0.4, 0.001, "bandpass", pan);
      }
      play(0.49, 0.23, 2350, 920, 0.077, 0.024, "bandpass", 0, 0.216);
      play(0.7, 0.035, 1430, 310, 0.041, 0.001, "triangle");
      break;
    }
    case "launch":
      // Atmospheric pad wash. The higher blast dies first as the ship climbs.
      play(0, 7.99, 74, 43, 0.15, 0.59, "triangle", 0, 5.2);
      play(0.12, 7.85, 130, 54, 1.42, 0.75, "lowpass", 0, 5.35);
      for (const side of [-1, 1]) {
        play(0.1, 7.65, 560, 112, 0.64, 0.64, "bandpass", side * 0.7, 4.8);
        play(0.28, 6.9, 1820, 310, 0.19, 0.57, "bandpass", side * 0.5, 3.9);
      }
      for (let i = 0; i < 16; i++) {
        play(
          0.43 + i * 0.34,
          0.85,
          185 + 44 * Math.sin(i),
          65,
          0.39,
          0.075,
          "bandpass",
        );
      }
      break;
    case "release":
      play(0, 0.18, 2050, 475, 0.21, 0.002, "bandpass");
      play(0.02, 0.32, 145, 58, 0.19, 0.003, "triangle");
      play(0.155, 0.4, 240, 110, 0.09);
      play(0.17, 0.58, 1350, 350, 0.12, 0.025, "bandpass");
      break;
    case "map":
      chime(0, 440, 0.035, 0.28);
      chime(0.055, 659.25, 0.025, 0.3);
      break;
    case "collect":
      [329.63, 493.88, 659.25].forEach((f, i) => chime(i * 0.09, f));
      break;
    case "transfer":
      play(0, 1.85, 190, 1320, 0.19, 0.41, "bandpass");
      play(0, 1.82, 82.41, 164.81, 0.105, 0.42);
      break;
    case "lock":
      chime(0, 739.99, 0.058, 0.3);
      chime(0.08, 987.77, 0.048, 0.4);
      break;
    case "miss":
      play(0, 0.28, 275, 185, 0.07, 0.012, "triangle");
      play(0.125, 0.29, 185, 122, 0.06, 0.012, "triangle");
      break;
    case "activation":
      // A low resonant fifth blooms outward into a wide added-ninth chord.
      play(0, 4.25, 45, 82.41, 0.145, 1.32, "triangle");
      play(0.4, 7.4, 120, 2100, 0.18, 2.65, "bandpass");
      [82.41, 123.47, 164.81, 246.94, 329.63, 415.3, 493.88, 739.99].forEach(
        (f, i) => {
          const delay = 0.75 + i * 0.48;
          for (const side of [-1, 1]) {
            const pitch = f * (1 + side * 0.0016);
            play(
              delay,
              9.95 - delay,
              pitch * 0.999,
              pitch,
              0.049 / (1 + i * 0.27),
              1.35,
              "sine",
              side * 0.65,
              7 - delay,
            );
          }
        },
      );
      [659.25, 987.77, 1318.51].forEach((f, i) =>
        chime(4.5 + 0.63 * i, f, 0.028, 3.6),
      );
      break;
    case "victory":
      [164.81, 246.94, 329.63, 415.3, 493.88, 659.25].forEach((f, i) =>
        chime(i * 0.18, f, 0.067, 3.75),
      );
      break;
    case "fail":
      play(0, 1.7, 164.81, 55, 0.12, 0.026, "triangle");
      play(0.07, 1.2, 270, 73, 0.09, 0.012);
      break;
  }
}

export function cockpit() {
  let hum,
    cabin,
    drive,
    turbine,
    overtone,
    burst,
    next = 0,
    radio = 4.7,
    shadow = false,
    lastSite = 0;
  let activeThrust = false,
    reverse = false,
    cruising = false,
    muted = true,
    lastUpdate = -1,
    valveReady = 0,
    suppress = false;
  const calls = [];
  function start() {
    const audio = unlock();
    if (!audio || hum) return;
    const { ctx, mix, noise } = audio;
    cabin = ctx.createGain();
    cabin.gain.value = 0;
    cabin.connect(mix);
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    hum = ctx.createOscillator();
    hum.frequency.value = 58;
    hum.connect(gain).connect(cabin);
    hum.start();
    // Structure-borne pump vibration. A nearly harmonic second motor creates
    // a slow beat under load, audible even through small laptop speakers.
    drive = ctx.createGain();
    drive.gain.value = 0;
    drive.connect(cabin);
    turbine = ctx.createOscillator();
    overtone = ctx.createOscillator();
    const high = ctx.createGain();
    high.gain.value = 0.32;
    turbine.frequency.value = 90;
    overtone.frequency.value = 180;
    turbine.connect(drive);
    overtone.connect(high).connect(drive);
    turbine.start();
    overtone.start();
    for (const side of [-1, 1]) {
      const rumble = ctx.createBufferSource();
      const shell = ctx.createBiquadFilter();
      const ear = ctx.createStereoPanner();
      const trim = ctx.createGain();
      rumble.buffer = noise;
      rumble.loop = true;
      shell.type = "bandpass";
      shell.frequency.value = side < 0 ? 184 : 221;
      shell.Q.value = 0.78;
      ear.pan.value = side * 0.49;
      trim.gain.value = 6.2;
      rumble.connect(shell).connect(trim).connect(ear).connect(drive);
      rumble.start(0, side < 0 ? 0.35 : 1.13);
    }
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = 830;
    burst = ctx.createGain();
    burst.gain.value = 0;
    src.connect(filter).connect(burst).connect(cabin);
    src.start();
  }
  window.addEventListener("keydown", start);
  window.addEventListener("pointerdown", start);
  document.addEventListener("visibilitychange", () => {
    if (!engine) return;
    if (document.hidden) {
      engine.ctx.suspend().catch(() => {});
      calls[lastSite]?.pause();
    } else engine.ctx.resume().catch(() => {});
  });
  // Null speed is the explicit pause signal. Coasting at zero still has
  // cabin ventilation. Older capture callers can omit both new arguments.
  return (
    site,
    thrust,
    covered,
    impact,
    adventure = false,
    speed = 0,
    braking = false,
  ) => {
    if (!hum) return;
    const { ctx } = engine;
    const t = ctx.currentTime;
    if (speed === null || document.hidden) {
      if (!muted) cabin.gain.setTargetAtTime(0, t, 0.022);
      calls[lastSite]?.pause();
      muted = true;
      return;
    }
    if (muted) {
      cabin.gain.setTargetAtTime(1, t, 0.11);
      muted = false;
      lastUpdate = -1;
      shadow = covered;
    }
    const mix = cabin;
    const load = Math.sqrt(Math.min(1, Math.max(0, speed) / 5000));
    const brake = braking && speed > 0.9;
    if (brake && !reverse && t >= valveReady) {
      // Opposing valves close a fraction of a second apart.
      voice(mix, 0, 0.27, 1740, 370, 0.16, 0.004, "bandpass", -0.48);
      voice(mix, 0.043, 0.39, 1260, 224, 0.13, 0.006, "bandpass", 0.5);
      voice(mix, 0.02, 0.49, 157, 64, 0.05, 0.014, "triangle");
      valveReady = t + 0.45;
    }
    if (speed > 960 && !cruising) {
      cruising = true;
      voice(mix, 0, 1.38, 96, 193, 0.041, 0.28);
      voice(mix, 0.09, 1.46, 178, 640, 0.071, 0.39, "bandpass");
    } else if (speed < 430 && cruising) {
      cruising = false;
      voice(mix, 0, 0.93, 194, 97, 0.036, 0.085);
    }
    if (
      t - lastUpdate > 0.085 ||
      brake !== reverse ||
      !!thrust !== activeThrust
    ) {
      const rpm = 87 + load * 64 + (brake ? 23 : thrust ? 8 : 0);
      const tau = brake ? 0.075 : 0.21;
      const spin = brake ? 0.041 : thrust ? 0.031 : 0.008;
      turbine.frequency.setTargetAtTime(rpm, t, tau);
      overtone.frequency.setTargetAtTime(2 * rpm + 0.47 + load * 1.25, t, tau);
      drive.gain.setTargetAtTime(spin * (0.21 + 0.79 * load), t, tau);
      hum.frequency.setTargetAtTime(
        56 + Math.sin(t * 0.49) * 0.42 + load * 11 + (thrust ? 2.7 : 0),
        t,
        0.25,
      );
      burst.gain.setTargetAtTime(
        brake ? 0.21 : thrust ? 0.16 - load * 0.065 : 0,
        t,
        0.039,
      );
      activeThrust = !!thrust;
      reverse = brake;
      lastUpdate = t;
    }
    if (impact) {
      const volume = Math.min(0.3, 0.045 * impact.speed);
      voice(mix, 0, 0.25, 112, 61, volume);
      voice(mix, 0, 0.085, 314, 169, volume * 0.48);
      voice(mix, 0, 0.38, 57, 31, volume * 0.7);
      voice(mix, 0, 0.16, 1400, 290, volume * 0.76, 0.002, "bandpass");
    }
    if (t > next && speed < 430) {
      voice(mix, 0, 0.011, 2700, 1460, 0.036, 0.0007);
      next = t + 0.04 + Math.random() * (site === 2 ? 0.32 : 3.8);
    }
    if (shadow !== covered && speed < 80) {
      shadow = covered;
      voice(mix, 0, 0.48, 215, 116, 0.047);
      voice(mix, 0, 0.33, 146, 79, 0.037);
    }
    if (site !== lastSite || adventure !== suppress) {
      calls[lastSite]?.pause();
      lastSite = site;
      suppress = adventure;
      radio = t + 2.2;
    }
    if (!adventure && t > radio) {
      radio = t + 56;
      const call = (calls[site] ??= new Audio("/call" + site + ".ogg"));
      call.currentTime = 0;
      call.volume = 0.63;
      voice(mix, 0, 0.055, 1350, 730, 0.036);
      call.play().catch(() => {
        radio = t + 8;
      });
    }
  };
}
