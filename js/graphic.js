/* Build 1080x1350 graphics offscreen and export with html-to-image. */
const GFX = (() => {
  const { esc, confShort } = CFP;

  function stage() {
    let s = document.getElementById("gfx-stage");
    if (!s) { s = document.createElement("div"); s.id = "gfx-stage"; document.body.append(s); }
    return s;
  }

  function header(data, title, tag) {
    const t = data.through;
    const phase = t.championship_games_pending === 0 && t.championship_games_played > 0
      ? "After conference championships"
      : t.championship_games_played > 0 ? "Conference championship weekend" : `Through week ${t.max_week}`;
    const day = new Date(data.generated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return `
      <div class="slab"></div><div class="grain"></div>
      <div class="tag">${tag}<small>${esc(data.season)} SEASON</small></div>
      <div class="hd">
        <div class="kick">${esc(phase)}</div>
        <div class="ttl">${title}</div>
        <div class="meta">${esc(day)} · ${esc(t.games_counted.toLocaleString())} D1 games · retroactive margin-aware Elo</div>
      </div>`;
  }

  const footer = (right) =>
    `<div class="ft"><b>CFP<i>/</i>ELO</b><span>${right}</span></div>`;

  function mv(t, data) {
    if (!data.compared_to) return `<span class="flat">${esc(t.record)}</span>`;
    if (t.new_top25 || t.rank_change == null) return `<span class="new">NEW</span>`;
    if (t.rank_change > 0) return `<span class="up">▲${t.rank_change}</span>`;
    if (t.rank_change < 0) return `<span class="down">▼${-t.rank_change}</span>`;
    return `<span class="flat">—</span>`;
  }

  function top25(data) {
    const rows = data.teams.slice(0, 25).map((t) => `
      <div class="row ${t.rank <= 4 ? "top" : ""}">
        <div class="n">${t.rank}</div>
        <div class="sw" style="background:${esc(t.color)}"></div>
        <div class="t"><b>${esc(t.team)}</b><span>${esc(t.record)} · ${esc(confShort(t.conference))}</span></div>
        <div class="v"><b>${Math.round(t.rating)}</b>${mv(t, data)}</div>
      </div>`);
    return `<div class="gfx">${header(data, "The Elo <em>25</em>", "D1<br>Top 25")}
      <div class="cols"><div>${rows.slice(0, 13).join("")}</div><div>${rows.slice(13).join("")}</div></div>
      ${footer(`Top G6: ${esc(data.top_g6?.team ?? "—")} (#${data.top_g6?.rank ?? "—"}) · all ${data.teams.length} D1 teams rated`)}</div>`;
  }

  function bracket(data) {
    const p = data.playoff;
    const s = Object.fromEntries(p.field.map((t) => [t.seed, t]));
    const fr = Object.fromEntries(p.first_round.map((g) => [g.high, g]));
    const pod = (bye, hi, lo) => {
      const g = fr[hi];
      const fav = g.high_win_prob >= 0.5;
      const line = (seed, prob, isFav) => `
        <div class="fr ${isFav ? "fav" : ""}"><span class="s2">${seed}</span><span class="sw" style="background:${esc(s[seed].color)}"></span>
        <b>${esc(s[seed].team)}</b><span class="p">${Math.round(prob * 100)}%</span></div>`;
      return `<div class="pod">
        <div class="bye"><span class="sd">${bye}</span><b>${esc(s[bye].team)}</b><span class="rec">${esc(s[bye].record)} · BYE</span></div>
        <div class="lbl">vs. first-round winner</div>
        ${line(hi, g.high_win_prob, fav)}${line(lo, 1 - g.high_win_prob, !fav)}
      </div>`;
    };
    const seedOf = (name) => p.field.find((t) => t.team === name)?.seed ?? "";
    const c = p.chalk;
    const semi = (a, b) => `<div class="ln"><i>${seedOf(a)}</i>${esc(a)}</div><div class="vs">VS</div><div class="ln"><i>${seedOf(b)}</i>${esc(b)}</div>`;
    const champ = p.field.find((t) => t.team === c.champion);
    const out = p.first_four_out.map((t) => `<b>${esc(t.team)}</b> #${t.rank}`).join(" · ");
    return `<div class="gfx">${header(data, "The <em>Bracket</em>", "12-team<br>CFP")}
      <div class="pods">${pod(1, 8, 9)}${pod(4, 5, 12)}${pod(2, 7, 10)}${pod(3, 6, 11)}</div>
      <div class="right">
        <div class="box"><h5>Semifinal · Elo picks</h5>${semi(c.quarterfinals[0], c.quarterfinals[1])}</div>
        <div class="box"><h5>Semifinal · Elo picks</h5>${semi(c.quarterfinals[2], c.quarterfinals[3])}</div>
        <div class="box champ"><h5>Elo national champion</h5><div class="ct">${esc(c.champion)}</div><div class="cs">${champ ? `#${champ.seed} seed · ${esc(champ.record)}` : ""}</div></div>
        <div class="box"><h5>Power 4 champions</h5>${Object.entries(data.champions).map(([k, v]) =>
          `<div class="ch"><span>${esc(k)}</span><b>${esc(v.team)}${v.status === "projected" ? " <em>PROJ</em>" : ""}</b></div>`).join("")}</div>
        <div class="box"><h5>First four out</h5><div class="out">${out}</div></div>
      </div>
      ${footer("Auto-bids: P4 champs · top G6 · Notre Dame if top 12 · straight seeding")}</div>`;
  }

  async function render(kind, data) {
    const s = stage();
    s.innerHTML = kind === "bracket" ? bracket(data) : top25(data);
    await document.fonts.ready;
    const node = s.firstElementChild;
    const url = await htmlToImage.toPng(node, { width: 1080, height: 1350, pixelRatio: 1, cacheBust: true, backgroundColor: "#0a0d14" });
    s.innerHTML = "";
    return url;
  }

  // Button -> modal preview -> download.
  function wire(button, kind, getData) {
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.innerHTML = `<div class="box"><div class="body"></div><div class="acts">
      <button class="btn ghost" data-x>Close</button><a class="btn" data-dl>Download PNG</a></div></div>`;
    document.body.append(modal);
    const body = modal.querySelector(".body");
    const dl = modal.querySelector("[data-dl]");
    modal.addEventListener("click", (e) => { if (e.target === modal || e.target.hasAttribute("data-x")) modal.classList.remove("open"); });
    button.addEventListener("click", async () => {
      const data = getData();
      if (!data) return;
      body.innerHTML = `<div class="wait">Rendering 1080×1350…</div>`;
      dl.removeAttribute("href");
      modal.classList.add("open");
      try {
        const url = await render(kind, data);
        const day = data.generated_at.slice(0, 10);
        body.innerHTML = `<img alt="${kind} graphic preview" src="${url}">`;
        dl.href = url;
        dl.download = `cfp-elo-${kind}-${day}.png`;
      } catch (err) {
        body.innerHTML = `<div class="err">Export failed: ${esc(err.message || err)}</div>`;
      }
    });
  }

  return { render, wire };
})();
