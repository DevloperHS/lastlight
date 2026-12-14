const points = [
  [132, 140, "EARTH ORBIT"],
  [284, 83, "LUNAR FOUNDRY"],
  [504, 199, "SOLAR RELAY"],
  [621, 94, "BERTH 07"],
  [92, 180, "EARTH GRID"],
];
const $ = (id) => document.getElementById(id);
const items = ["Guidance wheel", "Heat shield", "Inverter"];
export function chart(i, count, review) {
  $("mapTitle").textContent = [
    "Recover the wheel",
    "Collect the shield",
    "Salvage the inverter",
    "Complete the array",
    "Return to Earth",
  ][i];
  $("mapStatus").textContent =
    "FLIGHT MAP  /  " +
    (review ? "CURRENT COURSE" : "ROUTE UNLOCKED") +
    "   ·   " +
    (i + 1) +
    " / 5";
  $("mapText").textContent = [
    "Three parts are missing from Collector 07. The guidance wheel broke free beside the cargo bay. Recover it to decode the next location.",
    "The wheel points to a heat shield at the lunar foundry. Approach the service pallet above the tanks.",
    "The shield lets you enter the inner swarm. Use infrared at the relay and release the inverter catches.",
    "The last collector is repaired. Fly it into the marked square between the docked satellites.",
    "The extractor is running. Take the link back to Earth and reconnect the shelter grid.",
  ][i];
  $("plot").textContent = review
    ? "Resume flight"
    : "Plot course  ›  " + points[i][2];
  $("manifest").innerHTML = items
    .map(
      (name, j) =>
        '<span class="' +
        (j < count ? "fitted" : "") +
        '">' +
        (j < count ? "✓ " : "□ ") +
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
        (j <= i ? 1 : 0.35) +
        '"><circle r="' +
        (j === i ? 11 : 6) +
        '" fill="#08131f" stroke="' +
        (j === i ? "#ffbf73" : "#7dd6c3") +
        '" stroke-width="2"/><text y="' +
        (j === 4 || j === 2 ? 40 : -25) +
        '" text-anchor="middle">' +
        (j <= i ? name : "LOCKED") +
        "</text></g>",
    )
    .join("");
  Array.from($("roads").children).forEach((path, j) =>
    path.setAttribute("class", j < i ? "old" : j === i ? "next" : ""),
  );
  navigate(i, review ? 1 : 0);
}
export function navigate(i, f) {
  const line = $("roads").children[i],
    p = line.getPointAtLength(f * line.getTotalLength());
  $("shipPin").setAttribute("cx", p.x);
  $("shipPin").setAttribute("cy", p.y);
}
