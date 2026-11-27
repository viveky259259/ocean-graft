// Illustrative hero animation for ocean-graft:
// Visualizes 1 warm template forking into 7 isolated parallel coding agents,
// an isolated checkpoint rewind on pod 6, pre-commit conflict detection + 2-slot
// test evaluation, 7 clean PRs raised, and a calm isolated finish.
(() => {
  const root = document.getElementById("motif");
  if (!root) return;

  const PODS = [
    { id: "search", agent: "Claude", port: ":4100", pr: "#101", cloneMs: 12, batch: 0, bars: [42, 68, 54], note: "Full-text search index on branch ocean-graft/search" },
    { id: "tags", agent: "Codex", port: ":4110", pr: "#102", cloneMs: 11, batch: 0, bars: [58, 44, 62], note: "Tag query filter on branch ocean-graft/tags" },
    { id: "auth", agent: "Cursor", port: ":4120", pr: "#103", cloneMs: 13, batch: 1, bars: [72, 52, 40], note: "Session middleware on branch ocean-graft/auth" },
    { id: "paging", agent: "Gemini", port: ":4130", pr: "#104", cloneMs: 11, batch: 1, bars: [48, 60, 36], overlap: true, note: "Cursor paging fix, overlap on src/store.ts caught before PR" },
    { id: "export", agent: "OpenCode", port: ":4140", pr: "#105", cloneMs: 12, batch: 2, bars: [64, 50, 70], note: "JSON and CSV export on branch ocean-graft/export" },
    { id: "cache", agent: "Claude", port: ":4150", pr: "#106", cloneMs: 12, batch: 2, bars: [50, 66, 46], rewinds: true, note: "LRU cache, bad refactor rewound in 27 ms with zero sibling impact" },
    { id: "rate-limit", agent: "Codex", port: ":4160", pr: "#107", cloneMs: 13, batch: 3, bars: [44, 56, 60], overlap: true, note: "Per-IP throttle, rebased clean after conflict radar" },
  ];

  const PHASES = [
    {
      key: "create",
      label: "Create",
      start: 0,
      end: 3.2,
      title: "1. Warm template forks 7 isolated sessions in 12 ms each",
      sub: "Shared APFS blocks carry node_modules and .env with 4.4 MiB total delta instead of 738 MiB.",
    },
    {
      key: "agents",
      label: "7 agents",
      start: 3.2,
      end: 9.2,
      title: "2. Seven coding agents edit in parallel, walled off from each other",
      sub: "When cache breaks a refactor, ocean-graft rewinds only that pod in 27 ms while the other 6 never blink.",
    },
    {
      key: "evaluate",
      label: "Evaluate",
      start: 9.2,
      end: 14.4,
      title: "3. Conflict radar scans 21 pairs, then 2 queue slots run all 7 test suites",
      sub: "paging and rate-limit overlap on src/store.ts is caught before commit; peak RSS stays under 556 MB.",
    },
    {
      key: "pr",
      label: "Raise PR",
      start: 14.4,
      end: 17.8,
      title: "4. Verified branches export cleanly as 7 pull requests",
      sub: "ocean-graft imports ocean-graft/<session> branches and opens #101 through #107 with green tests.",
    },
    {
      key: "done",
      label: "Isolated",
      start: 17.8,
      end: 22.8,
      title: "Work done smartly, in complete isolation.",
      sub: "7 parallel agents shipped 7 verified PRs from 1 warm template. 4.4 MiB delta, 0 cross-bleed, 0 broken checkouts.",
    },
  ];
  const TOTAL = PHASES[PHASES.length - 1].end;

  // Geometry constants inside 640x456 viewBox
  const TPL_X = 128;
  const TPL_Y = 228;
  const POD_X = 192;
  const POD_W = 248;
  const POD_H = 44;
  const POD_YS = PODS.map((_, i) => 48 + i * 60); // 48, 108, 168, 228, 288, 348, 408
  const GATE_X = 478;
  const SLOT1_Y = 176;
  const SLOT2_Y = 280;
  const PR_X = 552;
  const PR_W = 74;

  function bezierLeft(y) {
    const cx = TPL_X + (POD_X - TPL_X) * 0.56;
    return `M ${TPL_X} ${TPL_Y} C ${cx} ${TPL_Y}, ${cx} ${y}, ${POD_X} ${y}`;
  }
  function bezierRight(y, i) {
    const startX = POD_X + POD_W;
    const slotY = i % 2 === 0 ? SLOT1_Y : SLOT2_Y;
    const cx1 = startX + 20;
    const cx2 = GATE_X - 18;
    return `M ${startX} ${y} C ${cx1} ${y}, ${cx2} ${slotY}, ${GATE_X} ${slotY}`;
  }
  function bezierToPr(y, i) {
    const startX = GATE_X + 26;
    const slotY = i % 2 === 0 ? SLOT1_Y : SLOT2_Y;
    const cx1 = startX + 22;
    const cx2 = PR_X - 18;
    return `M ${startX} ${slotY} C ${cx1} ${slotY}, ${cx2} ${y}, ${PR_X} ${y}`;
  }

  const podsMarkup = PODS.map((p, i) => {
    const cy = POD_YS[i];
    const top = cy - POD_H / 2;
    return `
      <g class="ha-pod" id="ha-pod-${i}" data-pod="${i}" tabindex="0" role="button" aria-label="${p.id} session run by ${p.agent} on port ${p.port}">
        <rect class="ha-pod-bg" x="${POD_X}" y="${top}" width="${POD_W}" height="${POD_H}" rx="6" />
        <rect class="ha-pod-wall" x="${POD_X}" y="${top + 6}" width="3" height="${POD_H - 12}" rx="1.5" />
        <circle class="ha-pod-dot" cx="${POD_X + 14}" cy="${cy - 6}" r="3.2" />
        <text class="ha-pod-name" x="${POD_X + 23}" y="${cy - 2}">${p.id}</text>
        <text class="ha-pod-meta" x="${POD_X + 23}" y="${cy + 12}">${p.agent} ${p.port}</text>

        <g class="ha-bars" transform="translate(${POD_X + 114}, ${cy - 11})">
          <rect class="ha-track" x="0" y="0" width="76" height="4" rx="2" />
          <rect class="ha-bar ha-b1" id="ha-b1-${i}" x="0" y="0" width="0" height="4" rx="2" />
          <rect class="ha-track" x="0" y="9" width="76" height="4" rx="2" />
          <rect class="ha-bar ha-b2" id="ha-b2-${i}" x="0" y="9" width="0" height="4" rx="2" />
          <rect class="ha-track" x="0" y="18" width="76" height="4" rx="2" />
          <rect class="ha-bar ha-b3" id="ha-b3-${i}" x="0" y="18" width="0" height="4" rx="2" />
        </g>

        <text class="ha-pod-status" id="ha-st-${i}" x="${POD_X + POD_W - 10}" y="${cy + 4}" text-anchor="end">ready</text>
      </g>`;
  }).join("");

  const prsMarkup = PODS.map((p, i) => {
    const cy = POD_YS[i];
    return `
      <g class="ha-pr" id="ha-pr-${i}">
        <rect class="ha-pr-bg" x="${PR_X}" y="${cy - 14}" width="${PR_W}" height="28" rx="5" />
        <g transform="translate(${PR_X + 9}, ${cy - 6})" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
          <circle cx="2.5" cy="2.5" r="1.7" />
          <circle cx="2.5" cy="10" r="1.7" />
          <circle cx="9.5" cy="10" r="1.7" />
          <path d="M2.5 4.2v4.1M9.5 8.3V4.8c0-1.2-.8-2.1-2-2.1H6.2" />
        </g>
        <text class="ha-pr-num" x="${PR_X + 25}" y="${cy + 4}">${p.pr}</text>
        <circle class="ha-pr-check" cx="${PR_X + PR_W - 10}" cy="${cy}" r="3" />
      </g>`;
  }).join("");

  root.innerHTML = `
    <figure class="ha-shell" aria-label="Illustrative animation of 7 isolated coding agents running on ocean-graft">
      <div class="ha-topbar">
        <div class="ha-steps" role="tablist" aria-label="Animation stage">
          ${PHASES.map(
            (p, i) =>
              `<button type="button" class="ha-step" data-ha-step="${i}" aria-selected="${i === 0}">${p.label}</button>`
          ).join("")}
        </div>
        <div class="ha-ctrls">
          <button type="button" class="ha-btn" id="ha-play" aria-label="Pause animation">Pause</button>
          <button type="button" class="ha-btn" id="ha-replay" aria-label="Replay animation">Replay</button>
        </div>
        <div class="ha-timeline" aria-hidden="true"><div class="ha-timeline-fill" id="ha-tl"></div></div>
      </div>

      <div class="ha-canvas-wrap">
        <svg class="ha-svg" viewBox="0 0 640 456" role="img" aria-labelledby="ha-svg-title ha-svg-desc">
          <title id="ha-svg-title">ocean-graft 7-agent parallel lifecycle</title>
          <desc id="ha-svg-desc">One warm repository template forks into 7 isolated copy-on-write agent sessions, recovers a broken edit via rewind inside one session without touching siblings, catches an overlap via conflict radar, runs tests through 2 queue slots, and opens 7 clean pull requests.</desc>

          <defs>
            <pattern id="ha-dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="0.9" fill="#23201b" />
            </pattern>
          </defs>

          <rect x="0" y="0" width="640" height="456" fill="url(#ha-dots)" />

          <!-- Subtle column labels -->
          <text class="ha-zone-lbl" x="72" y="18" text-anchor="middle">Warm template</text>
          <text class="ha-zone-lbl" x="316" y="18" text-anchor="middle">7 isolated agent sessions</text>
          <text class="ha-zone-lbl" x="491" y="18" text-anchor="middle">Eval</text>
          <text class="ha-zone-lbl" x="589" y="18" text-anchor="middle">PRs</text>

          <!-- Left CoW fan-out curves -->
          <g id="ha-left-wires">
            ${POD_YS.map((y, i) => `<path class="ha-wire" id="ha-wl-${i}" d="${bezierLeft(y)}" />`).join("")}
          </g>

          <!-- Right eval & PR wires -->
          <g id="ha-right-wires">
            ${POD_YS.map((y, i) => `<path class="ha-wire" id="ha-wr-${i}" d="${bezierRight(y, i)}" />`).join("")}
            ${POD_YS.map((y, i) => `<path class="ha-wire" id="ha-wp-${i}" d="${bezierToPr(y, i)}" />`).join("")}
          </g>

          <!-- Conflict overlap arc between pod 4 (paging, index 3) and pod 7 (rate-limit, index 6) -->
          <path class="ha-conflict-arc" id="ha-conflict-arc" d="M ${POD_X + POD_W} ${POD_YS[3]} C ${POD_X + POD_W + 30} ${POD_YS[3] + 24}, ${POD_X + POD_W + 30} ${POD_YS[6] - 24}, ${POD_X + POD_W} ${POD_YS[6]}" />

          <!-- Moving data packets along wires -->
          <g id="ha-packets">
            ${POD_YS.map((_, i) => `<circle class="ha-pkt" id="ha-pkt-l-${i}" r="3.2" cx="-20" cy="-20" />`).join("")}
            ${POD_YS.map((_, i) => `<circle class="ha-pkt" id="ha-pkt-r-${i}" r="3" cx="-20" cy="-20" />`).join("")}
          </g>

          <!-- Left Origin: Stacked Copy-on-Write Template g1 -->
          <g class="ha-tpl" id="ha-tpl">
            <rect class="ha-tpl-card" x="16" y="150" width="112" height="156" rx="8" />
            <text class="ha-tpl-title" x="28" y="174">template g1</text>
            <text class="ha-tpl-sub" x="28" y="190">notes-app, 89 MB</text>

            <rect class="ha-layer" x="28" y="204" width="88" height="22" rx="4" />
            <text class="ha-layer-t" x="36" y="219">.git (main)</text>
            <rect class="ha-layer" x="28" y="232" width="88" height="22" rx="4" />
            <text class="ha-layer-t" x="36" y="247">node_modules</text>
            <rect class="ha-layer" x="28" y="260" width="88" height="22" rx="4" />
            <text class="ha-layer-t" x="36" y="275">.env (warm)</text>

            <text class="ha-tpl-foot" id="ha-tpl-foot" x="28" y="297">APFS clonefile</text>
            <circle class="ha-tpl-port" id="ha-tpl-port" cx="${TPL_X}" cy="${TPL_Y}" r="4.5" />
          </g>

          <!-- Compact isolation badge beneath template -->
          <g class="ha-iso-box" id="ha-iso-box">
            <rect x="16" y="324" width="112" height="72" rx="6" />
            <text class="ha-iso-k" x="26" y="343">Physical delta</text>
            <text class="ha-iso-v" id="ha-iso-disk" x="26" y="360">0.0 MiB</text>
            <text class="ha-iso-k" x="26" y="376">Cross-bleed</text>
            <text class="ha-iso-ok" x="26" y="390">0 files</text>
          </g>

          <!-- Center 7 isolated agent pods -->
          <g id="ha-pods">
            ${podsMarkup}
          </g>

          <!-- Evaluation vertical scan sweep line -->
          <line class="ha-scan" id="ha-scan" x1="186" y1="30" x2="446" y2="30" />

          <!-- Rewind icon callout anchored inside pod 6 (cache) -->
          <g class="ha-rewind-badge" id="ha-rewind-badge" transform="translate(${POD_X + 148}, ${POD_YS[5]})">
            <rect x="-38" y="-11" width="76" height="22" rx="4" />
            <text x="0" y="3.5" text-anchor="middle">rewind 27 ms</text>
          </g>

          <!-- Right 2-Slot Flock Evaluation Gate -->
          <g class="ha-gate" id="ha-gate">
            <rect class="ha-gate-frame" x="${GATE_X - 4}" y="132" width="34" height="192" rx="6" />
            <rect class="ha-slot" id="ha-slot-0" x="${GATE_X + 1}" y="${SLOT1_Y - 22}" width="24" height="44" rx="4" />
            <text class="ha-slot-t" x="${GATE_X + 13}" y="${SLOT1_Y + 3}" text-anchor="middle">S1</text>
            <rect class="ha-slot" id="ha-slot-1" x="${GATE_X + 1}" y="${SLOT2_Y - 22}" width="24" height="44" rx="4" />
            <text class="ha-slot-t" x="${GATE_X + 13}" y="${SLOT2_Y + 3}" text-anchor="middle">S2</text>
            <text class="ha-gate-lbl" id="ha-gate-lbl" x="${GATE_X + 13}" y="340" text-anchor="middle">2 slots</text>
          </g>

          <!-- Right 7 PR pills -->
          <g id="ha-prs">
            ${prsMarkup}
          </g>
        </svg>
      </div>

      <figcaption class="ha-caption" id="ha-caption">
        <strong id="ha-cap-title">${PHASES[0].title}</strong>
        <span id="ha-cap-sub">${PHASES[0].sub}</span>
      </figcaption>
    </figure>
  `;

  // DOM handles
  const playBtn = document.getElementById("ha-play");
  const replayBtn = document.getElementById("ha-replay");
  const stepBtns = Array.from(root.querySelectorAll("[data-ha-step]"));
  const tlEl = document.getElementById("ha-tl");
  const tplEl = document.getElementById("ha-tpl");
  const isoDiskEl = document.getElementById("ha-iso-disk");
  const scanEl = document.getElementById("ha-scan");
  const conflictArcEl = document.getElementById("ha-conflict-arc");
  const rewindBadgeEl = document.getElementById("ha-rewind-badge");
  const slot0El = document.getElementById("ha-slot-0");
  const slot1El = document.getElementById("ha-slot-1");
  const gateLblEl = document.getElementById("ha-gate-lbl");
  const capEl = document.getElementById("ha-caption");
  const capTitleEl = document.getElementById("ha-cap-title");
  const capSubEl = document.getElementById("ha-cap-sub");

  const wl = PODS.map((_, i) => document.getElementById(`ha-wl-${i}`));
  const wr = PODS.map((_, i) => document.getElementById(`ha-wr-${i}`));
  const wp = PODS.map((_, i) => document.getElementById(`ha-wp-${i}`));
  const pktL = PODS.map((_, i) => document.getElementById(`ha-pkt-l-${i}`));
  const pktR = PODS.map((_, i) => document.getElementById(`ha-pkt-r-${i}`));
  const podEls = PODS.map((_, i) => ({
    g: document.getElementById(`ha-pod-${i}`),
    b1: document.getElementById(`ha-b1-${i}`),
    b2: document.getElementById(`ha-b2-${i}`),
    b3: document.getElementById(`ha-b3-${i}`),
    st: document.getElementById(`ha-st-${i}`),
    pr: document.getElementById(`ha-pr-${i}`),
  }));

  function placePacket(circle, pathEl, frac, color) {
    if (!pathEl || frac < 0 || frac > 1) {
      circle.setAttribute("opacity", "0");
      return;
    }
    const len = pathEl.getTotalLength();
    const pt = pathEl.getPointAtLength(len * frac);
    circle.setAttribute("cx", pt.x.toFixed(1));
    circle.setAttribute("cy", pt.y.toFixed(1));
    circle.setAttribute("fill", color);
    circle.setAttribute("opacity", "1");
  }

  function hidePacket(circle) {
    circle.setAttribute("opacity", "0");
  }

  let hoveredPod = null;

  function renderCaption(phaseIdx) {
    if (hoveredPod !== null) {
      const p = PODS[hoveredPod];
      capEl.classList.remove("is-done");
      capTitleEl.textContent = `${p.id} (${p.agent}, port ${p.port})`;
      capSubEl.textContent = p.note;
      return;
    }
    const ph = PHASES[phaseIdx];
    capEl.classList.toggle("is-done", phaseIdx === 4);
    capTitleEl.textContent = ph.title;
    capSubEl.textContent = ph.sub;
  }

  function setPod(i, cls, status, barScale) {
    const p = PODS[i];
    const el = podEls[i];
    el.g.setAttribute("class", `ha-pod ${cls}${hoveredPod === i ? " is-hover" : ""}`);
    el.st.textContent = status;
    const s = Math.max(0, Math.min(1, barScale));
    el.b1.setAttribute("width", (p.bars[0] * s).toFixed(1));
    el.b2.setAttribute("width", (p.bars[1] * Math.max(0, s * 1.15 - 0.15)).toFixed(1));
    el.b3.setAttribute("width", (p.bars[2] * Math.max(0, s * 1.25 - 0.25)).toFixed(1));
  }

  function renderAt(t) {
    const clamped = Math.max(0, Math.min(TOTAL, t));
    tlEl.style.width = `${(clamped / TOTAL) * 100}%`;

    let phaseIdx = 0;
    for (let i = 0; i < PHASES.length; i++) {
      if (clamped >= PHASES[i].start) phaseIdx = i;
    }
    stepBtns.forEach((b, i) => b.setAttribute("aria-selected", String(i === phaseIdx)));
    renderCaption(phaseIdx);

    // Defaults
    scanEl.setAttribute("opacity", "0");
    conflictArcEl.setAttribute("class", "ha-conflict-arc");
    rewindBadgeEl.setAttribute("opacity", "0");
    slot0El.setAttribute("class", "ha-slot");
    slot1El.setAttribute("class", "ha-slot");
    gateLblEl.textContent = "2 slots";

    // ACT 1: Create (0 .. 3.2s)
    if (clamped < 3.2) {
      tplEl.setAttribute("class", "ha-tpl is-active");
      let cloned = 0;
      PODS.forEach((p, i) => {
        const sT = 0.35 + i * 0.32;
        hidePacket(pktR[i]);
        wr[i].setAttribute("class", "ha-wire");
        wp[i].setAttribute("class", "ha-wire");
        podEls[i].pr.setAttribute("class", "ha-pr");

        if (clamped < sT) {
          setPod(i, "is-idle", "wait", 0);
          wl[i].setAttribute("class", "ha-wire");
          hidePacket(pktL[i]);
        } else if (clamped < sT + 0.42) {
          cloned += 1;
          const f = (clamped - sT) / 0.42;
          setPod(i, "is-create", `${p.cloneMs} ms`, 0);
          wl[i].setAttribute("class", "ha-wire on-amber");
          placePacket(pktL[i], wl[i], f, "#e5a03c");
        } else {
          cloned += 1;
          setPod(i, "is-warm", "warm", 0.08);
          wl[i].setAttribute("class", "ha-wire on-amber-soft");
          hidePacket(pktL[i]);
        }
      });
      isoDiskEl.textContent = `${(cloned * 0.62).toFixed(1)} MiB`;
      return;
    }

    // ACT 2: 7 Agents Updating Simultaneously (3.2 .. 9.2s)
    if (clamped < 9.2) {
      const local = clamped - 3.2;
      const frac = local / 6.0;
      tplEl.setAttribute("class", "ha-tpl");
      isoDiskEl.textContent = `${(4.3 + frac * 0.1).toFixed(1)} MiB`;

      PODS.forEach((p, i) => {
        wl[i].setAttribute("class", "ha-wire on-dim");
        wr[i].setAttribute("class", "ha-wire");
        wp[i].setAttribute("class", "ha-wire");
        hidePacket(pktL[i]);
        hidePacket(pktR[i]);
        podEls[i].pr.setAttribute("class", "ha-pr");

        // Isolated rewind moment on Pod 6 (`cache`) while other 6 keep working smoothly
        if (p.rewinds && local > 2.2 && local < 3.8) {
          const rwPhase = local - 2.2;
          if (rwPhase < 0.6) {
            setPod(i, "is-err", "error", 0.55);
          } else {
            setPod(i, "is-rewind", "27 ms", 0.35);
            rewindBadgeEl.setAttribute("opacity", "1");
          }
          return;
        }

        const speed = 0.88 + (i % 3) * 0.09;
        const progress = Math.min(1, frac * speed);
        if (progress < 0.98) {
          setPod(i, "is-edit", "editing", progress);
        } else {
          setPod(i, "is-warm", "saved", 1);
        }
      });
      return;
    }

    // ACT 3: Evaluate, Conflict Radar Sweep + 2-Slot Test Queue (9.2 .. 14.4s)
    if (clamped < 14.4) {
      const local = clamped - 9.2;
      tplEl.setAttribute("class", "ha-tpl");
      isoDiskEl.textContent = "4.4 MiB";

      if (local < 1.7) {
        // Vertical conflict scan sweeps cleanly from top pod to bottom pod
        const sweepF = Math.min(1, local / 1.15);
        const scanY = 34 + sweepF * 392;
        scanEl.setAttribute("y1", scanY.toFixed(1));
        scanEl.setAttribute("y2", scanY.toFixed(1));
        scanEl.setAttribute("opacity", local < 1.3 ? "0.9" : "0");

        const caught = local >= 0.72;
        const resolved = local >= 1.38;
        conflictArcEl.setAttribute("class", resolved ? "ha-conflict-arc is-resolved" : caught ? "ha-conflict-arc is-hit" : "ha-conflict-arc");
        gateLblEl.textContent = caught ? (resolved ? "rebased" : "1 overlap") : "conflicts";

        PODS.forEach((p, i) => {
          wl[i].setAttribute("class", "ha-wire on-dim");
          wr[i].setAttribute("class", "ha-wire on-dim");
          wp[i].setAttribute("class", "ha-wire");
          hidePacket(pktL[i]);
          hidePacket(pktR[i]);
          podEls[i].pr.setAttribute("class", "ha-pr");

          if (p.overlap && caught && !resolved) {
            setPod(i, "is-err", "overlap", 1);
          } else if (p.overlap && resolved) {
            setPod(i, "is-warm", "rebased", 1);
          } else {
            setPod(i, "is-warm", "clean", 1);
          }
        });
      } else {
        // 4 test batches through 2 flock queue slots (~0.85s per batch)
        const qt = local - 1.7;
        const batch = Math.floor(qt / 0.85);
        const batchFrac = (qt % 0.85) / 0.85;
        let activeSlots = 0;

        PODS.forEach((p, i) => {
          wl[i].setAttribute("class", "ha-wire on-dim");
          wp[i].setAttribute("class", "ha-wire");
          hidePacket(pktL[i]);
          podEls[i].pr.setAttribute("class", "ha-pr");

          if (p.batch < batch) {
            setPod(i, "is-pass", "pass", 1);
            wr[i].setAttribute("class", "ha-wire on-green-soft");
            hidePacket(pktR[i]);
          } else if (p.batch === batch) {
            activeSlots += 1;
            setPod(i, "is-test", "testing", 1);
            wr[i].setAttribute("class", "ha-wire on-blue");
            placePacket(pktR[i], wr[i], batchFrac, "#5c95f5");
          } else {
            setPod(i, "is-warm", "queued", 1);
            wr[i].setAttribute("class", "ha-wire on-dim");
            hidePacket(pktR[i]);
          }
        });
        if (activeSlots >= 1) slot0El.setAttribute("class", "ha-slot is-busy");
        if (activeSlots >= 2) slot1El.setAttribute("class", "ha-slot is-busy");
        gateLblEl.textContent = `${activeSlots}/2 slots`;
      }
      return;
    }

    // ACT 4: Raise 7 PRs (14.4 .. 17.8s)
    if (clamped < 17.8) {
      const local = clamped - 14.4;
      tplEl.setAttribute("class", "ha-tpl");
      isoDiskEl.textContent = "4.4 MiB";
      slot0El.setAttribute("class", "ha-slot is-done");
      slot1El.setAttribute("class", "ha-slot is-done");
      gateLblEl.textContent = "7/7 pass";

      PODS.forEach((p, i) => {
        wl[i].setAttribute("class", "ha-wire on-dim");
        wr[i].setAttribute("class", "ha-wire on-green-soft");
        hidePacket(pktL[i]);
        setPod(i, "is-pass", "pass", 1);

        const pStart = i * 0.36;
        if (local < pStart) {
          wp[i].setAttribute("class", "ha-wire on-dim");
          hidePacket(pktR[i]);
          podEls[i].pr.setAttribute("class", "ha-pr");
        } else if (local < pStart + 0.45) {
          const f = (local - pStart) / 0.45;
          wp[i].setAttribute("class", "ha-wire on-green");
          placePacket(pktR[i], wp[i], f, "#47b863");
          podEls[i].pr.setAttribute("class", "ha-pr");
        } else {
          wp[i].setAttribute("class", "ha-wire on-green");
          hidePacket(pktR[i]);
          podEls[i].pr.setAttribute("class", "ha-pr is-open");
        }
      });
      return;
    }

    // ACT 5: Calm Isolated Completion (17.8 .. 22.8s)
    tplEl.setAttribute("class", "ha-tpl is-done");
    isoDiskEl.textContent = "4.4 MiB";
    slot0El.setAttribute("class", "ha-slot is-done");
    slot1El.setAttribute("class", "ha-slot is-done");
    gateLblEl.textContent = "7/7 pass";

    PODS.forEach((_, i) => {
      wl[i].setAttribute("class", "ha-wire on-green-soft");
      wr[i].setAttribute("class", "ha-wire on-green-soft");
      wp[i].setAttribute("class", "ha-wire on-green");
      hidePacket(pktL[i]);
      hidePacket(pktR[i]);
      setPod(i, "is-pass", "isolated", 1);
      podEls[i].pr.setAttribute("class", "ha-pr is-open");
    });
  }

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduced;
  let elapsed = reduced ? TOTAL - 0.1 : 0;
  let lastTs = null;

  function syncPlayBtn() {
    playBtn.textContent = playing ? "Pause" : "Play";
    playBtn.setAttribute("aria-label", playing ? "Pause animation" : "Play animation");
  }
  syncPlayBtn();

  playBtn.addEventListener("click", () => {
    playing = !playing;
    if (playing && elapsed >= TOTAL - 0.15) elapsed = 0;
    lastTs = null;
    syncPlayBtn();
  });

  replayBtn.addEventListener("click", () => {
    elapsed = 0;
    playing = true;
    lastTs = null;
    syncPlayBtn();
    renderAt(0);
  });

  stepBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-ha-step"));
      elapsed = PHASES[idx].start + 0.05;
      lastTs = null;
      renderAt(elapsed);
    });
  });

  podEls.forEach((el, i) => {
    el.g.addEventListener("mouseenter", () => {
      hoveredPod = i;
      renderAt(elapsed);
    });
    el.g.addEventListener("mouseleave", () => {
      hoveredPod = null;
      renderAt(elapsed);
    });
    el.g.addEventListener("focus", () => {
      hoveredPod = i;
      renderAt(elapsed);
    });
    el.g.addEventListener("blur", () => {
      hoveredPod = null;
      renderAt(elapsed);
    });
  });

  function tick(ts) {
    if (lastTs === null) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;
    if (playing) {
      elapsed += dt;
      if (elapsed >= TOTAL) elapsed = 0;
      renderAt(elapsed);
    }
    requestAnimationFrame(tick);
  }

  renderAt(elapsed);
  requestAnimationFrame(tick);
})();
