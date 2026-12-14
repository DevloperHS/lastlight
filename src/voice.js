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
  timer = setTimeout(silence, Math.max(4300, text.length * 61));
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
