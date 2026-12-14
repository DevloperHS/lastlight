const points = [
  [132, 140, "EARTH ORBIT"],
  [284, 83, "LUNAR FOUNDRY"],
  [504, 199, "SOLAR RELAY"],
  [621, 94, "BERTH 07"],
  [92, 180, "EARTH GRID"],
];
const $ = (id) => document.getElementById(id);
const items = ["Guidance wheel", "Heat shield", "Inverter"];
export function chart(i, collected, review) {
  const fitted = (j) => collected.has(j) || (j === 3 && i === 4);
  const available = (j) =>
    j < 3 || (collected.size === 3 && (j === 3 || i === 4));
  $("mapTitle").textContent = [
    "Recover the wheel",
    "Collect the shield",
    "Salvage the inverter",
    "Complete the array",
    "Return to Earth",
  ][i];
  $("mapStatus").textContent =
    "FLIGHT MAP  /  " +
    (collected.size < 3 ? "SALVAGE" : "GRID RESTORATION") +
    "   ·   " +
    collected.size +
    " / 3 PARTS FITTED";
  const brief = [
    "The wheel is drifting beside the cargo bay in Earth orbit.",
    "Look above the tanks at the lunar foundry for the folded shield.",
    "Use infrared at the solar relay to release both inverter catches.",
    "The last collector is repaired. Fly it into the marked square between the docked satellites.",
    "The extractor is running. Take the link back to Earth and reconnect the shelter grid.",
  ][i];
  $("mapText").textContent =
    (collected.size < 3 ? "Choose any missing part with 1, 2 or 3. " : "") +
    brief;
  $("plot").textContent = review
    ? "Resume flight"
    : "Plot course  ›  " + points[i][2];
  $("manifest").innerHTML = items
    .map(
      (name, j) =>
        '<span class="' +
        (fitted(j) ? "fitted" : "") +
        '">' +
        (fitted(j) ? "✓ " : "□ ") +
        (j + 1) +
        " · " +
        name +
        "</span>",
    )
    .join("");
  $("pins").innerHTML = points
    .map(
      ([x, y, name], j) =>
        '<g transform="translate(' +
        x +
        " " +
        y +
        ')" opacity="' +
        (available(j) ? 1 : 0.35) +
        '"><circle r="' +
        (j === i ? 11 : 6) +
        '" fill="#08131f" stroke="' +
        (j === i ? "#ffbf73" : fitted(j) ? "#7dd6c3" : "#e5eef9") +
        '" stroke-width="2"/><text y="' +
        (j === 4 || j === 2 ? 40 : -25) +
        '" text-anchor="middle">' +
        (available(j)
          ? (fitted(j) ? "✓ " : "") + (j < 3 ? j + 1 + " · " : "") + name
          : "LOCKED") +
        "</text></g>",
    )
    .join("");
  Array.from($("roads").children).forEach((path, j) =>
    path.setAttribute("class", fitted(j) ? "old" : j === i ? "next" : ""),
  );
  navigate(i, review ? 1 : 0);
}
export function navigate(i, f) {
  const line = $("roads").children[i],
    p = line.getPointAtLength(f * line.getTotalLength());
  $("shipPin").setAttribute("cx", p.x);
  $("shipPin").setAttribute("cy", p.y);
}
