// Interactive ocean-graft session table for the hero.
// Enhances pre-rendered static HTML when present so raw-HTML crawlers see the full table.
(() => {
  const art = document.getElementById("motif");
  if (!art || art.querySelector(".session-console")) return;

  const rows = [
    { key: "fork", name: "search", port: ":4100", detail: "+0.6 MB APFS delta", state: "warm 12 ms", color: "var(--amber)" },
    { key: "conflicts", name: "tags", port: ":4110", detail: "src/store.ts overlap", state: "conflict", color: "var(--red)" },
    { key: "rewind", name: "fix-limit", port: ":4120", detail: "saved pre-rewind-1", state: "rewound 27 ms", color: "var(--green)" },
    { key: "preview", name: "validation", port: ":4130", detail: "wake-on-request relay", state: "asleep 3.3 MB", color: "var(--blue)" },
  ];

  art.innerHTML = `
    <div class="session-console" role="region" aria-label="Interactive ocean-graft session table">
      <div class="sc-bar">
        <span class="sc-bar-cmd">$ ocean-graft ls</span>
        <span class="sc-bar-meta">notes-app, template g1, 89 MB</span>
      </div>
      <div class="sc-head" aria-hidden="true">
        <span></span><span>session</span><span>port</span><span>notes</span><span>state</span>
      </div>
      <div class="sc-rows">
        ${rows
          .map(
            (r, i) => `
          <button type="button" class="sc-row${i === 0 ? " on" : ""}" data-hero-row="${r.key}" style="--row-c:${r.color}">
            <span class="sc-dot" aria-hidden="true"></span>
            <span class="sc-name">${r.name}</span>
            <span class="sc-port">${r.port}</span>
            <span class="sc-detail">${r.detail}</span>
            <span class="sc-state">${r.state}</span>
          </button>`
          )
          .join("")}
      </div>
      <div class="sc-foot">
        <span>queue <strong>2 of 4 slots</strong></span>
        <span>4 sessions, <strong>3.94 MiB</strong> APFS delta</span>
      </div>
    </div>
    <p class="sc-caption">Select a session row to load its recorded output in the walkthrough below.</p>
  `;
})();
