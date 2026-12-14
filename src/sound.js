export function cockpit() {
  let ctx,
    hum,
    next = 0,
    burst,
    radio = 4.7,
    shadow = false,
    lastSite = 0;
  const calls = [0, 1, 2].map((n) => new Audio("/call" + n + ".ogg"));
  function start() {
    if (ctx) return;
    ctx = new AudioContext();
    const g = ctx.createGain();
    g.gain.value = 0.042;
    g.connect(ctx.destination);
    hum = ctx.createOscillator();
    hum.frequency.value = 58;
    hum.connect(g);
    hum.start();
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() - 0.5;
    const src = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    src.buffer = buffer;
    src.loop = true;
    f.type = "bandpass";
    f.frequency.value = 830;
    burst = ctx.createGain();
    burst.gain.value = 0;
    src.connect(f).connect(burst).connect(ctx.destination);
    src.start();
  }
  function ping(freq, seconds, vol) {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime;
    tone.frequency.setValueAtTime(freq, t);
    tone.frequency.exponentialRampToValueAtTime(freq * 0.54, t + seconds);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(t + seconds);
  }
  window.addEventListener("keydown", start, { once: true });
  window.addEventListener("pointerdown", start, { once: true });
  return (site, thrust, covered, impact) => {
    if (!ctx) return;
    const t = ctx.currentTime;
    if (impact) {
      const volume = Math.min(0.32, 0.045 * impact.speed);
      ping(112, 0.25, volume);
      ping(314, 0.085, volume * 0.48);
      ping(57, 0.38, volume * 0.7);
    }
    burst.gain.setTargetAtTime(thrust ? 0.24 : 0, t, 0.039);
    if (t > next) {
      ping(2700, 0.009, 0.048);
      next = t + Math.random() * (site === 2 ? 0.31 : 3.8);
    }
    if (shadow !== covered) {
      shadow = covered;
      ping(215, 0.48, 0.047);
      ping(146, 0.33, 0.037);
    }
    if (site !== lastSite) {
      calls[lastSite].pause();
      lastSite = site;
      radio = t + 2.2;
    }
    hum.frequency.setTargetAtTime(
      56 + Math.sin(t * 0.49) * 0.42 + thrust * 2.7,
      t,
      0.25,
    );
    if (t > radio) {
      radio = t + 56;
      const call = calls[site];
      call.currentTime = 0;
      call.volume = 0.63;
      ping(1350, 0.055, 0.036);
      call.play().catch(() => {
        radio = t + 8;
      });
    }
  };
}
