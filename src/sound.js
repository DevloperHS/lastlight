export function cockpit() {
  let ctx,
    hum,
    next = 0,
    burst,
    radio = 5,
    shadow = false,
    voice = 0;
  const lines = [
    "Survey one. Telemetry locked.",
    "Guidance green. Continue the pass.",
    "Copy, survey. Maintain separation.",
  ];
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
  return (site, thrust, covered) => {
    if (!ctx) return;
    const t = ctx.currentTime;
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
    if (t > radio && "speechSynthesis" in window) {
      radio = t + 26;
      const msg = new SpeechSynthesisUtterance(lines[voice++ % 3]);
      msg.lang = "en-US";
      msg.volume = 0.29;
      msg.rate = 1.08;
      speechSynthesis.speak(msg);
    }
  };
}
