/* Shared shell + helpers. The site only reads JSON from data/. */
const CFP = (() => {
  const PAGES = [
    ["index.html", "Top 25", "top25"],
    ["bracket.html", "Bracket", "bracket"],
    ["full.html", "Full D1", "full"],
    ["methodology.html", "Method", "method"],
  ];

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function shell() {
    const page = document.body.dataset.page;
    const mast = document.createElement("header");
    mast.className = "mast";
    mast.innerHTML = `
      <div class="mast-in">
        <a class="brand" href="index.html">CFP<b>/</b>ELO <small>D1 COMPUTER RANKING</small></a>
        <nav class="links">${PAGES.map(([h, l, k]) => `<a href="${h}" ${k === page ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
      </div>
      <div class="stamp"><div class="stamp-in"><span class="dot"></span><span id="stamp">Loading…</span></div></div>`;
    document.body.prepend(mast);
    const foot = document.createElement("footer");
    foot.className = "site";
    foot.innerHTML = `<div><span>CFP/ELO · retroactive margin-aware Elo · every FBS + FCS team</span><span>Data: CollegeFootballData.com</span></div>`;
    document.body.append(foot);
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }

  async function load() {
    const res = await fetch("data/rankings.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`data/rankings.json: HTTP ${res.status}`);
    const data = await res.json();
    document.getElementById("stamp").innerHTML =
      `Last updated <strong>${esc(fmtDate(data.generated_at))}</strong> · through ${esc(data.through.label)}`;
    return data;
  }

  function fail(err) {
    const m = document.querySelector("main");
    m.innerHTML = `<div class="err">Couldn't load rankings: ${esc(err.message)}. Run <code>python scripts/update.py</code> to generate site/data/rankings.json.</div>`;
    const s = document.getElementById("stamp");
    if (s) s.textContent = "No data";
  }

  // Readable text on a team colour.
  function ink(hex) {
    const h = (hex || "#555").replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0a0d14" : "#ffffff";
  }

  function chip(t, logos = true) {
    if (logos && t.logo) {
      return `<span class="chip has-logo" data-c="${esc(t.color)}" data-i="${ink(t.color)}" data-a="${esc(String(t.abbr).slice(0, 4))}" style="box-shadow: inset 0 -3px 0 ${esc(t.color)}"><img loading="lazy" alt="" src="${esc(t.logo)}" onerror="CFP.noLogo(this)"></span>`;
    }
    return `<span class="chip" style="background:${esc(t.color)};color:${ink(t.color)}">${esc(t.abbr).slice(0, 4)}</span>`;
  }

  function noLogo(img) {
    const c = img.parentNode;
    c.classList.remove("has-logo");
    c.style.cssText = `background:${c.dataset.c};color:${c.dataset.i}`;
    c.textContent = c.dataset.a;
  }

  function move(t, data) {
    if (!data.compared_to) return `<span class="mv flat">–</span>`;
    if (t.new_top25) return `<span class="mv new">NEW</span>`;
    const c = t.rank_change;
    if (c == null) return `<span class="mv new">NEW</span>`;
    if (c > 0) return `<span class="mv up">↑${c}</span>`;
    if (c < 0) return `<span class="mv down">↓${-c}</span>`;
    return `<span class="mv flat">–</span>`;
  }

  const confShort = (c) => ({
    "American Athletic": "American", "Conference USA": "C-USA", "Mid-American": "MAC", "Mountain West": "MWC",
    "FBS Independents": "Independent", "FCS Independents": "FCS Ind.", "Missouri Valley": "MVFC",
  }[c] || c);

  function download(dataUrl, name) {
    const a = document.createElement("a");
    a.href = dataUrl; a.download = name; document.body.append(a); a.click(); a.remove();
  }

  shell();
  return { load, fail, esc, chip, noLogo, ink, move, confShort, download, fmtDate };
})();
