/* Intersection Watch stats page.
   Reads the app's "Export CSV" files from data/ (falls back to sample/ until they're uploaded)
   and lists clips from the clips/ folder through GitHub's public API. */
const REPO = "matt-albar/traffic-cam";
const C = { ink: "#264653", teal: "#2a9d8f", gold: "#e9c46a", sand: "#f4a261", sienna: "#e76f51", muted: "#b9c1c8", grid: "#efece6", surface: "#ffffff" };
const num = d3.format(","), pct = d3.format(".0%"), pct1 = d3.format(".1%");
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hourLbl = h => h === 0 ? "12a" : h < 12 ? `${h}a` : h === 12 ? "12p" : `${h - 12}p`;
const dateOf = s => s.slice(0, 10), hourOf = s => +s.slice(11, 13);
const dowOf = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).getDay();
const niceDate = (s, f = "%b %d") => d3.timeFormat(f)(new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
const lightColor = s => ({ green: C.teal, yellow: C.gold, red: C.sienna }[s] || C.muted);

/* tooltip */
const tt = document.getElementById("tt");
const showTip = (e, h) => { tt.innerHTML = h; tt.style.opacity = 1; moveTip(e); };
const moveTip = e => { const r = tt.getBoundingClientRect(); let x = e.clientX + 14, y = e.clientY + 14; if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14; tt.style.left = x + "px"; tt.style.top = y + "px"; };
let touched = 0;
const justTapped = () => Date.now() - touched < 700;   // phones send a stray mouseleave right after a tap
const hideTip = () => { if (!justTapped()) tt.style.opacity = 0; };
addEventListener("touchstart", () => { touched = Date.now(); tt.style.opacity = 0; }, { passive: true });
addEventListener("scroll", () => tt.style.opacity = 0, { passive: true });
/* On phones charts are drawn at their real width, so the text stays readable instead of shrinking with the drawing. */
const phone = () => innerWidth <= 640;
const chartW = (id, W, upTo = 640) => innerWidth <= upTo ? Math.max(240, document.getElementById(id).clientWidth) : W;
const dayEvery = n => Math.ceil(n / (phone() ? 4 : 8));
const hover = (sel, f) => sel.on("mouseenter", (e, d) => showTip(e, f(d))).on("mousemove", moveTip).on("mouseleave", hideTip);
const legend = (id, items) => document.getElementById(id).innerHTML = items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("");

function fresh(id, W, H) { const el = d3.select("#" + id); el.selectAll("*").remove(); return el.append("svg").attr("viewBox", `0 0 ${W} ${H}`); }
function yAxis(svg, y, x0, x1, ticks, fmt) {
  svg.append("g").attr("class", "grid").selectAll("line").data(ticks).join("line").attr("x1", x0).attr("x2", x1).attr("y1", y).attr("y2", y);
  svg.append("g").selectAll("text").data(ticks).join("text").attr("x", x0 - 6).attr("y", d => y(d) + 4).attr("text-anchor", "end").text(fmt);
}
const barPath = (x, y, w, h, r = 3) => { r = Math.min(r, w / 2, h); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
const hBarPath = (x, y, w, h, r = 3) => { r = Math.min(r, h / 2, w); return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`; };

function hbars(id, data, { color = C.teal, fmt = num, labelW = 150, tip }) {
  // phones: the label sits above its bar, so the bar gets the whole width
  const up = phone(), top = up ? 20 : 0, bar = 22, W = chartW(id, 540), rh = up ? 52 : 32, H = rh * data.length + 24, m = { l: up ? 2 : labelW, r: up ? 96 : 70 }, svg = fresh(id, W, H);
  if (!data.length) { svg.append("text").attr("x", 10).attr("y", 20).text("Nothing recorded yet."); return; }
  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.v)]).nice().range([m.l, W - m.r]);
  svg.append("g").attr("class", "grid").selectAll("line").data(x.ticks(up ? 2 : 4)).join("line").attr("x1", x).attr("x2", x).attr("y1", 0).attr("y2", H - 22);
  svg.append("g").selectAll("text").data(x.ticks(up ? 2 : 4)).join("text").attr("x", x).attr("y", H - 6).attr("text-anchor", d => up && !d ? "start" : "middle").text(fmt);
  const g = svg.append("g").selectAll("g").data(data).join("g").attr("transform", (d, i) => `translate(0,${i * rh + 4})`);
  hover(g.append("path").attr("d", d => hBarPath(x(0), top, Math.max(1, x(d.v) - x(0)), bar)).attr("fill", d => d.color || color), tip);
  g.append("text").attr("x", up ? 2 : m.l - 8).attr("y", up ? 13 : bar / 2 + 4).attr("text-anchor", up ? "start" : "end").attr("class", "lbl").text(d => d.k);
  g.append("text").attr("class", "halo").attr("x", d => x(d.v) + 6).attr("y", top + bar / 2 + 4).text(d => d.note || fmt(d.v));
}

/* ---------- when was the camera recording? ----------
   Averages divide by the time really recorded, not by whole days: the camera was off for parts of some.
   The data has no on/off record, so a long stretch without a single vehicle counts as "off": over 15 minutes
   between 6am and 11pm, over 90 minutes at night (when quiet stretches of half an hour are normal).
   Returns { "2026-12-11 17": share of that hour recorded, ... }. */
const clock = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16), +s.slice(17, 19));
function recorded(cars, from) {
  const H = 3600e3, t = cars.map(r => clock(r.time)).sort((a, b) => a - b), cov = {};
  const add = (a, b) => { a = Math.max(a, from || 0);
    while (a < b) { const end = Math.min(b, (Math.floor(a / H) + 1) * H), k = new Date(a).toISOString().slice(0, 13).replace("T", " "); cov[k] = (cov[k] || 0) + (end - a) / H; a = end; } };
  let start = t[0];
  for (let i = 1; i < t.length; i++) {
    const h = new Date(t[i - 1]).getUTCHours(), limit = h >= 6 && h < 23 ? 15 : 90;
    if (t[i] - t[i - 1] > limit * 60e3) { add(start, t[i - 1]); start = t[i]; }
  }
  if (t.length) add(start, t[t.length - 1]);
  return cov;
}
/* hours recorded, added up by any grouping of the "date hour" keys */
const hoursBy = (cov, f) => d3.rollup(Object.entries(cov), v => d3.sum(v, d => d[1]), d => f(d[0]));
const perHour = (n, hours) => hours >= .25 ? n / hours : null;     // too little recorded to say

/* ---------- load ---------- */
async function load(dir) {
  const files = ["cars_through_intersection", "people_on_foot", "traffic_light_phases", "incidents"];
  const out = await Promise.all(files.map(f => d3.csv(`${dir}/${f}.csv?v=${Date.now()}`)));
  return { cars: out[0], people: out[1], phases: out[2], incidents: out[3] };
}
(async function main() {
  let D, sample = false;
  try { D = await load("data"); } catch (e) { D = await load("sample"); sample = true; }
  document.getElementById("sample-banner").hidden = !sample;
  render(D);
  let w = innerWidth, t;   // redraw when a phone rotates or the window crosses a layout width
  addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { if (innerWidth !== w && Math.min(w, innerWidth) <= 900) render(D); w = innerWidth; }, 150); });
  clips(D.incidents);
})();

function render({ cars, people, phases, incidents }) {
  const days = [...new Set(cars.map(r => dateOf(r.time)))].sort();
  const nDays = Math.max(1, days.length);
  const dayType = {}; days.forEach(d => dayType[d] = [0, 6].includes(dowOf(d)) ? "we" : "wd");
  const cov = recorded(cars), hoursRec = d3.sum(Object.values(cov)), dayHours = hoursBy(cov, dateOf);
  const hourHours = hoursBy(cov, hourOf), hourCars = d3.rollup(cars, v => v.length, r => hourOf(r.time));
  const perDay = d3.sum(d3.range(24), h => perHour(hourCars.get(h) || 0, hourHours.get(h) || 0) || 0);   // a typical full day
  const inc = incidents.filter(r => r.status !== "deleted" && r.type !== "Saved by hand");
  const red = inc.filter(r => /red light/i.test(r.type)).length;
  const crossed = people.filter(r => r.crossed_in_intersection === "yes").length;
  document.getElementById("range").textContent = days.length ? `${niceDate(days[0], "%b %d, %Y")} – ${niceDate(days[days.length - 1], "%b %d, %Y")} · ${num(Math.round(hoursRec))} hours recorded over ${nDays} day${nDays === 1 ? "" : "s"}` : "";
  const tiles = [[num(cars.length), "vehicles counted"], [num(Math.round(perDay)), "vehicles on a typical day"], [num(people.length), "people on foot"],
    [people.length ? pct(crossed / people.length) : "–", "of walkers crossed in the intersection"], [num(inc.length), "incidents flagged", "warn"], [num(red), "possible red-light runners", "warn"]];
  document.getElementById("tiles").innerHTML = tiles.map(([b, s, c]) => `<div class="tile ${c || ""}"><b>${b}</b><span>${s}</span></div>`).join("");

  /* typical day */
  { const cnt = { wd: Array(24).fill(0), we: Array(24).fill(0) };
    cars.forEach(r => cnt[dayType[dateOf(r.time)]][hourOf(r.time)]++);
    const series = [["wd", "Weekdays", C.teal], ["we", "Weekends", C.sienna]].filter(s => days.some(d => dayType[d] === s[0]))
      .map(([k, n, c]) => { const hrs = hoursBy(cov, t => dayType[dateOf(t)] === k ? hourOf(t) : -1); return { k, n, c, v: cnt[k].map((v, h) => ({ h, v: perHour(v, hrs.get(h) || 0) })) }; });
    legend("lg-day", series.map(s => [s.c, `${s.n}`]));
    const W = chartW("c-day", 540), H = 260, m = { t: 10, r: 12, b: 26, l: 40 }, svg = fresh("c-day", W, H);
    const x = d3.scaleLinear().domain([0, 23]).range([m.l, W - m.r]), y = d3.scaleLinear().domain([0, d3.max(series.flatMap(s => s.v), d => d.v) || 1]).nice().range([H - m.b, m.t]);
    yAxis(svg, y, m.l, W - m.r, y.ticks(4), num);
    svg.append("g").selectAll("text").data([0, 3, 6, 9, 12, 15, 18, 21]).join("text").attr("x", x).attr("y", H - 8).attr("text-anchor", "middle").text(hourLbl);
    series.forEach(s => svg.append("path").attr("d", d3.line().defined(d => d.v != null).x(d => x(d.h)).y(d => y(d.v)).curve(d3.curveMonotoneX)(s.v)).attr("fill", "none").attr("stroke", s.c).attr("stroke-width", 2.5));
    const cross = svg.append("line").attr("y1", m.t).attr("y2", H - m.b).attr("stroke", C.muted).style("opacity", 0);
    const dots = svg.append("g").selectAll("circle").data(series).join("circle").attr("r", 5).attr("fill", s => s.c).attr("stroke", "#fff").attr("stroke-width", 2).style("opacity", 0);
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).attr("fill", "transparent")
      .on("mousemove", e => { const h = Math.max(0, Math.min(23, Math.round(x.invert(d3.pointer(e)[0]))));
        cross.attr("x1", x(h)).attr("x2", x(h)).style("opacity", 1); dots.attr("cx", x(h)).attr("cy", s => y(s.v[h].v || 0)).style("opacity", s => s.v[h].v == null ? 0 : 1);
        showTip(e, `<b>${hourLbl(h)}–${hourLbl((h + 1) % 24)}</b><br>` + series.map(s => s.v[h].v == null ? `${s.n}: not recorded yet` : `${s.n}: ${num(Math.round(s.v[h].v))} vehicles/hour`).join("<br>")); })
      .on("mouseleave", () => { if (justTapped()) return; cross.style("opacity", 0); dots.style("opacity", 0); hideTip(); });
    const peak = series.flatMap(s => s.v.map(d => ({ ...d, n: s.n }))).reduce((a, b) => !a || b.v > a.v ? b : a, null);
    const px = peak ? Math.max(m.l + 75, Math.min(W - m.r - 75, x(peak.h))) : 0;
    if (peak) svg.append("text").attr("class", "lbl halo").attr("x", px).attr("y", Math.max(10, y(peak.v) - 9)).attr("text-anchor", "middle").text(`${peak.n} peak ${hourLbl(peak.h)}: ${num(Math.round(peak.v))}/hr`);
  }
  /* daily totals */
  { const byDay = d3.rollups(cars, v => v.length, r => dateOf(r.time)).map(([k, v]) => ({ k, v })).sort((a, b) => d3.ascending(a.k, b.k));
    const W = chartW("c-daily", 540), H = 260, m = { t: 14, r: 8, b: 26, l: 46 }, svg = fresh("c-daily", W, H);
    const x = d3.scaleBand().domain(byDay.map(d => d.k)).range([m.l, W - m.r]).padding(.2), y = d3.scaleLinear().domain([0, d3.max(byDay, d => d.v) || 1]).nice().range([H - m.b, m.t]);
    yAxis(svg, y, m.l, W - m.r, y.ticks(4), num);
    const every = dayEvery(byDay.length);
    svg.append("g").selectAll("text").data(byDay.filter((d, i) => i % every === 0)).join("text").attr("x", d => x(d.k) + x.bandwidth() / 2).attr("y", H - 8).attr("text-anchor", "middle").text(d => niceDate(d.k));
    hover(svg.append("g").selectAll("path").data(byDay).join("path").attr("d", d => barPath(x(d.k), y(d.v), x.bandwidth(), y(0) - y(d.v))).attr("fill", d => dayType[d.k] === "we" ? C.sienna : C.teal).attr("opacity", d => (dayHours.get(d.k) || 0) < 20 ? .45 : 1),
      d => `<b>${niceDate(d.k, "%a, %b %d")}</b><br>${num(d.v)} vehicles in ${Math.round(dayHours.get(d.k) || 0)} hours recorded`);
  }
  /* heatmap */
  { const grid = d3.range(7).map(() => Array(24).fill(0)), hrs7 = hoursBy(cov, t => dowOf(t) * 24 + hourOf(t));
    cars.forEach(r => grid[dowOf(r.time)][hourOf(r.time)]++);
    const cells = []; grid.forEach((row, d) => row.forEach((v, h) => cells.push({ d, h, v: perHour(v, hrs7.get(d * 24 + h) || 0) })));
    /* phones: hours run down and days across, so all 168 cells fit without scrolling */
    const tall = phone(), W = chartW("c-heat", 1080, 900), x0 = tall ? 36 : 50, y0 = tall ? 22 : 0;
    const cw = tall ? (W - x0) / 7 : (W - x0 - 10) / 24, ch = tall ? 23 : 26, H = tall ? y0 + ch * 24 : ch * 7 + 26, svg = fresh("c-heat", W, H);
    const cx = c => x0 + (tall ? c.d : c.h) * cw, cy = c => y0 + (tall ? c.h : c.d) * ch;
    const col = d3.scaleSequential(d3.interpolateRgb("#eef7f5", C.ink)).domain([0, d3.max(cells, c => c.v) || 1]);
    hover(svg.append("g").selectAll("rect").data(cells).join("rect").attr("x", cx).attr("y", cy).attr("width", cw - 2).attr("height", ch - 2).attr("rx", 3)
      .attr("fill", c => c.v == null ? "#f6f5f2" : col(c.v)), c => c.v == null ? `${DOW[c.d]} ${hourLbl(c.h)}: not recorded yet` : `<b>${DOW[c.d]} ${hourLbl(c.h)}–${hourLbl((c.h + 1) % 24)}</b><br>${num(Math.round(c.v))} vehicles/hour on average`);
    const days7 = svg.append("g").selectAll("text").data(DOW).join("text").attr("class", "lbl").text(d => d);
    const hrs = svg.append("g").selectAll("text").data(d3.range(0, 24, tall || W > 600 ? 2 : 3)).join("text").text(hourLbl);
    if (tall) { days7.attr("x", (d, i) => x0 + i * cw + cw / 2).attr("y", 13).attr("text-anchor", "middle"); hrs.attr("x", x0 - 8).attr("y", h => y0 + h * ch + ch / 2 + 3).attr("text-anchor", "end"); }
    else { days7.attr("x", 42).attr("y", (d, i) => i * ch + ch / 2 + 4).attr("text-anchor", "end"); hrs.attr("x", h => x0 + h * cw + cw / 2).attr("y", H - 6).attr("text-anchor", "middle"); }
  }
  /* approach + class */
  const tot = cars.length || 1;
  hbars("c-appr", d3.rollups(cars, v => v.length, r => r.came_from || "Unknown").map(([k, v]) => ({ k, v, note: `${num(v)} · ${pct(v / tot)}` })).sort((a, b) => b.v - a.v),
    { tip: d => `<b>${d.k}</b><br>${num(d.v)} vehicles (${pct(d.v / tot)})<br>about ${num(Math.round(perDay * d.v / tot))} on a typical day` });
  hbars("c-class", d3.rollups(cars, v => v.length, r => r.vehicle_type || "unknown").map(([k, v]) => ({ k: k[0].toUpperCase() + k.slice(1), v, note: `${num(v)} · ${pct1(v / tot)}` })).sort((a, b) => b.v - a.v),
    { tip: d => `<b>${d.k}</b><br>${num(d.v)} (${pct1(d.v / tot)})` });

  /* pedestrians by hour */
  { const ph = Array(24).fill(0); people.forEach(r => ph[hourOf(r.time)]++);
    const hrs = people.length ? hoursBy(recorded(cars, d3.min(people, r => clock(r.time))), hourOf) : new Map();   // people were counted from a later date
    const data = ph.map((v, h) => ({ h, v: perHour(v, hrs.get(h) || 0) || 0 }));
    legend("lg-ped", [[C.teal, "People per hour"]]);
    const W = chartW("c-ped", 540), H = 240, m = { t: 10, r: 8, b: 26, l: 36 }, svg = fresh("c-ped", W, H);
    const x = d3.scaleBand().domain(d3.range(24)).range([m.l, W - m.r]).padding(.18), y = d3.scaleLinear().domain([0, d3.max(data, d => d.v) || 1]).nice().range([H - m.b, m.t]);
    yAxis(svg, y, m.l, W - m.r, y.ticks(4), num);
    svg.append("g").selectAll("text").data([0, 3, 6, 9, 12, 15, 18, 21]).join("text").attr("x", h => x(h) + x.bandwidth() / 2).attr("y", H - 8).attr("text-anchor", "middle").text(hourLbl);
    hover(svg.append("g").selectAll("path").data(data).join("path").attr("d", d => barPath(x(d.h), y(d.v), x.bandwidth(), y(0) - y(d.v), 2)).attr("fill", C.teal),
      d => `<b>${hourLbl(d.h)}–${hourLbl((d.h + 1) % 24)}</b><br>${d.v.toFixed(1)} people per hour on average`);
  }
  /* pedestrians per day, stacked */
  { const byDay = d3.rollups(people, v => ({ yes: v.filter(r => r.crossed_in_intersection === "yes").length, no: v.filter(r => r.crossed_in_intersection !== "yes").length }), r => dateOf(r.time))
      .map(([k, v]) => ({ k, ...v })).sort((a, b) => d3.ascending(a.k, b.k));
    legend("lg-pedday", [[C.teal, "Crossed in the intersection"], [C.muted, "Walked by"]]);
    const W = chartW("c-pedday", 540), H = 240, m = { t: 10, r: 8, b: 26, l: 40 }, svg = fresh("c-pedday", W, H);
    const x = d3.scaleBand().domain(byDay.map(d => d.k)).range([m.l, W - m.r]).padding(.2), y = d3.scaleLinear().domain([0, d3.max(byDay, d => d.yes + d.no) || 1]).nice().range([H - m.b, m.t]);
    yAxis(svg, y, m.l, W - m.r, y.ticks(4), num);
    const every = dayEvery(byDay.length);
    svg.append("g").selectAll("text").data(byDay.filter((d, i) => i % every === 0)).join("text").attr("x", d => x(d.k) + x.bandwidth() / 2).attr("y", H - 8).attr("text-anchor", "middle").text(d => niceDate(d.k));
    const tip = d => `<b>${niceDate(d.k, "%a, %b %d")}</b><br>${num(d.yes)} crossed · ${num(d.no)} walked by`;
    hover(svg.append("g").selectAll("rect").data(byDay).join("rect").attr("x", d => x(d.k)).attr("y", d => y(d.yes)).attr("width", x.bandwidth()).attr("height", d => Math.max(0, y(0) - y(d.yes) - 1)).attr("fill", C.teal), tip);
    hover(svg.append("g").selectAll("path").data(byDay).join("path").attr("d", d => barPath(x(d.k), y(d.yes + d.no), x.bandwidth(), Math.max(0, y(d.yes) - y(d.yes + d.no) - 1))).attr("fill", C.muted), tip);
  }

  /* light phase lengths */
  { const lights = d3.rollups(phases.filter(r => +r.seconds > 0 && +r.seconds < 600), v => ({ n: v.length, ...Object.fromEntries(["green", "yellow", "red"].map(c => [c, d3.median(v.filter(r => r.color === c), r => +r.seconds)])) }), r => r.light)
      .map(([k, v]) => ({ k, ...v })).filter(l => l.n >= 30 && l.green != null && l.red != null);   // skip boxes that rarely saw a change
    legend("lg-phase", [[C.teal, "Green"], [C.gold, "Yellow"], [C.sienna, "Red"]]);
    const up = phone(), top = up ? 20 : 0, gh = 62 + top, W = chartW("c-phase", 540), H = gh * Math.max(1, lights.length) + 30, m = { l: up ? 2 : 170, r: 44 }, svg = fresh("c-phase", W, H);
    const x = d3.scaleLinear().domain([0, d3.max(lights, l => Math.max(l.green || 0, l.red || 0)) || 1]).nice().range([m.l, W - m.r]);
    svg.append("g").attr("class", "grid").selectAll("line").data(x.ticks(5)).join("line").attr("x1", x).attr("x2", x).attr("y1", 0).attr("y2", H - 24);
    svg.append("g").selectAll("text").data(x.ticks(5)).join("text").attr("x", x).attr("y", H - 8).attr("text-anchor", d => up && !d ? "start" : "middle").text(d => d + "s");
    lights.forEach((l, i) => { const g = svg.append("g").attr("transform", `translate(0,${i * gh + 6})`);
      g.append("text").attr("x", up ? 2 : m.l - 8).attr("y", up ? 11 : 28).attr("text-anchor", up ? "start" : "end").attr("class", "lbl").text(l.k);
      ["green", "yellow", "red"].forEach((c, j) => { if (l[c] == null) return;
        hover(g.append("path").attr("d", hBarPath(x(0), top + j * 17, x(l[c]) - x(0), 13)).attr("fill", lightColor(c)), () => `<b>${l.k}: ${c}</b><br>typically ${l[c].toFixed(1)} seconds`);
        g.append("text").attr("class", "halo").attr("x", x(l[c]) + 5).attr("y", top + j * 17 + 11).text(`${l[c].toFixed(0)}s`); }); });
  }
  /* light when entered, by approach (100% stacked) - card hidden until the readings are reliable */
  if (document.getElementById("c-enter")) { /* only cars that came after dark */ const rows = d3.rollups(cars.filter(r => r.light_when_entered), v => { const n = v.length; return { n, green: v.filter(r => r.light_when_entered === "green").length / n, yellow: v.filter(r => r.light_when_entered === "yellow").length / n, red: v.filter(r => r.light_when_entered === "red").length / n }; }, r => r.came_from || "Unknown")
      .map(([k, v]) => ({ k, ...v })).filter(r => r.green + r.yellow + r.red > 0).sort((a, b) => b.red - a.red);
    legend("lg-enter", [[C.teal, "Green"], [C.gold, "Yellow"], [C.sienna, "Red"], [C.muted, "Light not read"]]);
    const up = phone(), top = up ? 16 : 0, W = chartW("c-enter", 540), rh = 28 + top, H = rh * Math.max(1, rows.length) + 26, m = { l: up ? 2 : 170, r: 62 }, svg = fresh("c-enter", W, H);
    const x = d3.scaleLinear().domain([0, 1]).range([m.l, W - m.r]);
    svg.append("g").selectAll("text").data([0, .5, 1]).join("text").attr("x", x).attr("y", H - 6).attr("text-anchor", "middle").text(pct);
    rows.forEach((r, i) => { const g = svg.append("g").attr("transform", `translate(0,${i * rh + 4})`); let acc = 0;
      g.append("text").attr("x", up ? 2 : m.l - 8).attr("y", up ? 12 : 15).attr("text-anchor", up ? "start" : "end").attr("class", "lbl").text(r.k);
      [["green", r.green], ["yellow", r.yellow], ["red", r.red], ["not read", 1 - r.green - r.yellow - r.red]].forEach(([c, v]) => { if (v <= 0.0005) return;
        hover(g.append("rect").attr("x", x(acc)).attr("y", top + 4).attr("width", Math.max(0, x(acc + v) - x(acc) - 2)).attr("height", 15).attr("fill", lightColor(c)), () => `<b>${r.k}</b><br>${pct1(v)} entered on ${c}<br>${num(Math.round(v * r.n))} of ${num(r.n)} vehicles`);
        acc += v; });
      g.append("text").attr("class", "lbl halo").attr("x", W - m.r + 6).attr("y", top + 15).text(`${pct1(r.red)} red`); });
  }

  /* incidents by type */
  { const t = d3.rollups(inc, v => v.length, r => r.type).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
    hbars("c-type", t, { color: C.sienna, labelW: 240, tip: d => `<b>${d.k}</b><br>${num(d.v)} flagged · ${(1000 * d.v / tot).toFixed(2)} per 1,000 vehicles` });
  }
  /* incidents by hour */
  { const ih = Array(24).fill(0), ch = Array(24).fill(0); inc.forEach(r => ih[hourOf(r.time)]++); cars.forEach(r => ch[hourOf(r.time)]++);
    const data = ih.map((v, h) => ({ h, v, rate: ch[h] ? 1000 * v / ch[h] : 0 }));
    legend("lg-ihour", [[C.sienna, "Incidents (hover or tap for the rate per 1,000 vehicles)"]]);
    const W = chartW("c-ihour", 540), H = 240, m = { t: 10, r: 8, b: 26, l: 30 }, svg = fresh("c-ihour", W, H);
    const x = d3.scaleBand().domain(d3.range(24)).range([m.l, W - m.r]).padding(.18), y = d3.scaleLinear().domain([0, d3.max(data, d => d.v) || 1]).nice().range([H - m.b, m.t]);
    yAxis(svg, y, m.l, W - m.r, y.ticks(4).filter(Number.isInteger), num);
    svg.append("g").selectAll("text").data([0, 3, 6, 9, 12, 15, 18, 21]).join("text").attr("x", h => x(h) + x.bandwidth() / 2).attr("y", H - 8).attr("text-anchor", "middle").text(hourLbl);
    hover(svg.append("g").selectAll("path").data(data).join("path").attr("d", d => barPath(x(d.h), y(d.v), x.bandwidth(), y(0) - y(d.v), 2)).attr("fill", C.sienna),
      d => `<b>${hourLbl(d.h)}–${hourLbl((d.h + 1) % 24)}</b><br>${d.v} incidents<br>${d.rate.toFixed(2)} per 1,000 vehicles that hour`);
  }
}

/* ---------- clips ---------- */
/* A YouTube playlist (link in youtube.txt): anything added to it shows here. */
async function playlist() {
  try {
    const r = await fetch(`youtube.txt?v=${Date.now()}`);
    if (!r.ok) return false;
    const line = (await r.text()).split(/\r?\n/).map(s => s.trim()).find(s => s && !s.startsWith("#"));
    const id = line && ((line.match(/[?&]list=([\w-]+)/) || [])[1] || (/^[\w-]{10,}$/.test(line) ? line : null));
    if (!id || /PASTE/i.test(id)) return false;   // still the example line
    document.getElementById("yt-playlist").innerHTML = `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=${id}" title="Clips from the traffic camera" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
    return true;
  } catch (e) { return false; }
}

async function clips(incidents) {
  const hasPlaylist = await playlist();
  const grid = document.getElementById("clip-grid"), filt = document.getElementById("clip-filters");
  let files = [];
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/contents/clips`);
    if (r.ok) files = (await r.json()).filter(f => /\.(mp4|webm|mov)$/i.test(f.name));
  } catch (e) { /* offline or rate-limited */ }
  const stem = s => (s || "").split(/[\\/]/).pop().replace(/\.(mp4|webm|mov)$/i, "").replace(/_shareable$/i, "");
  const byStem = Object.fromEntries(incidents.filter(r => r.clip).map(r => [stem(r.clip), r]));
  const items = files.map(f => { const r = byStem[stem(f.name)];
    return { src: `clips/${encodeURIComponent(f.name)}`, name: f.name, type: r ? r.type : "Flagged clip", time: r ? r.time : "", from: r ? r.came_from : "" }; })
    .sort((a, b) => d3.descending(a.time, b.time));
  if (!items.length) { grid.innerHTML = hasPlaylist ? "" : `<div class="empty">No clips uploaded yet. The worst ones will show up here.</div>`; return; }
  const types = ["All", ...new Set(items.map(i => i.type))];
  let cur = "All";
  const draw = () => {
    filt.innerHTML = types.map(t => `<button class="${t === cur ? "on" : ""}" data-t="${t}">${t}${t === "All" ? ` (${items.length})` : ` (${items.filter(i => i.type === t).length})`}</button>`).join("");
    filt.querySelectorAll("button").forEach(b => b.onclick = () => { cur = b.dataset.t; draw(); });
    grid.innerHTML = items.filter(i => cur === "All" || i.type === cur).map(i => `<div class="clip"><video controls preload="metadata" playsinline src="${i.src}"></video>
      <div class="meta"><span class="type">${i.type}</span><h4>${i.time ? niceDate(i.time, "%a, %b %d, %Y") + " · " + (+i.time.slice(11, 13) % 12 || 12) + ":" + i.time.slice(14, 16) + (hourOf(i.time) < 12 ? " AM" : " PM") : i.name}</h4>
      <p>${[i.from && `Came from: ${i.from}`].filter(Boolean).join(" · ")}</p></div></div>`).join("");
  };
  draw();
}

/* menu on small screens */
{ const btn = document.getElementById("menu"), nav = btn.closest(".nav");
  const set = open => { nav.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); };
  btn.addEventListener("click", () => set(!nav.classList.contains("open")));
  nav.querySelector("ul").addEventListener("click", e => { if (e.target.closest("a")) set(false); });
  addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
}
