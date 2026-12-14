import lines from "./lines.json" with { type: "json" };
let current,
  timer,
  enabled = true;
export function silence() {
  clearTimeout(timer);
  current?.pause();
  current = null;
  document.querySelector("#caption").hidden = true;
}
export function speak(id) {
  silence();
  const text = lines[id],
    cap = document.querySelector("#caption");
  cap.textContent = text;
  cap.hidden = false;
  if (enabled) {
    current = new Audio("/voice-" + id + ".ogg");
    current.volume = 0.83;
    current.play().catch(() => {});
  }
  const duration = {
    launch: 6950,
    release: 4110,
    fault: 4900,
    orbit: 4400,
    dock: 5100,
    power: 5650,
    online: 5250,
    saved: 6300,
  };
  timer = setTimeout(silence, duration[id] ?? Math.max(3000, text.length * 80));
}
export function toggleVoice() {
  enabled = !enabled;
  if (!enabled) current?.pause();
  document.querySelector("#voice").textContent = enabled
    ? "Voice on"
    : "Voice off";
}
if (typeof document !== "undefined")
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) silence();
  });
