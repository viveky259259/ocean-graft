// Interactive controls: install tabs, clipboard copy, synced hero session table
// and workflow terminal, and progressive enhancement for the pre-rendered 33-command reference.
(() => {
  async function copyText(text, btn, fallbackEl) {
    try {
      await navigator.clipboard.writeText(text);
      const orig = btn.textContent;
      btn.textContent = "Copied";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove("copied");
      }, 1500);
    } catch {
      if (fallbackEl) {
        const range = document.createRange();
        range.selectNodeContents(fallbackEl);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  }

  // 1. Copy-to-clipboard buttons for install blocks
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const el = document.getElementById(btn.getAttribute("data-copy"));
      if (!el) return;
      copyText(el.textContent.trim(), btn, el);
    });
  });

  // 2. Hero install tabs
  const tabs = Array.from(document.querySelectorAll(".install-tab"));
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute("aria-selected", String(active));
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !active;
      });
    });
  });

  // 3. Interactive workflow walkthrough synced with hero session table
  const specimens = {
    fork: {
      header: "ocean-graft new",
      title: "Warm workspaces in milliseconds",
      body: "Build the template once with dependencies installed. Each session gets its own .git directory, branch, .env, node_modules, and dedicated 10-port block while sharing unchanged blocks on disk.",
      m1Label: "Clone latency",
      m1Val: "13 ms on macOS, 1.5 ms on Linux",
      m2Label: "Disk delta for 6 sessions",
      m2Val: "3.94 MiB vs 632 MiB",
      term: `<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft init --setup "npm ci" --copy .env</span>
Template g1 ready: commit d323ab6b, 89 MB on disk, clone backend, 771 ms

<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft new search &amp;&amp; ocean-graft new tags</span>
Created search from template g1 in <span class="t-ok">12 ms</span> (branch ocean-graft/search, port 4100)
Created tags   from template g1 in <span class="t-ok">11 ms</span> (branch ocean-graft/tags,   port 4110)

<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft exec search -- npx vitest run</span>
<span class="t-ok">ok</span> test/app.test.ts (4 tests) <span class="t-dim">132 ms, no install step</span>`,
    },
    conflicts: {
      header: "ocean-graft conflicts",
      title: "Catch collisions before anyone commits",
      body: "Snapshots dirty working trees into throwaway git objects without touching HEAD or the index, then merges only overlapping pairs in parallel. It separates clean overlaps from line conflicts.",
      m1Label: "20 sessions, 190 pairs",
      m1Val: "440 ms cold, 42 ms cached",
      m2Label: "Working tree impact",
      m2Val: "0 edits to HEAD or index",
      term: `<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft conflicts</span>
Files changed, committed or not:
  fix-limit  2   search  4   tags  4   validation  4

  fix-limit + validation   <span class="t-ok">merge cleanly</span>, both change: src/app.ts, test/app.test.ts
  fix-limit + search       <span class="t-err">CONFLICT</span> in: src/store.ts
  search + tags            <span class="t-err">CONFLICT</span> in: src/app.ts, src/store.ts, test/app.test.ts
  tags + validation        <span class="t-err">CONFLICT</span> in: src/app.ts, test/app.test.ts

<span class="t-dim">Checked 4 session(s) (4 changed) and 6 overlapping pair(s) in 118 ms</span>`,
    },
    rewind: {
      header: "ocean-graft checkpoint and rewind",
      title: "Undo rm -rf node_modules in 226 ms",
      body: "Checkpoints store tracked files, the staged index, untracked files, .git state, and ignored dependencies. Rewind saves pre-rewind-N first and restores in place so live shells keep their working directory.",
      m1Label: "Full restore time",
      m1Val: "226 ms wall, 27 ms restore for 1,506 files",
      m2Label: "Disk for 5 checkpoints",
      m2Val: "3.4 MiB physical, 99.2% shared",
      term: `<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft checkpoint risky before-migration</span>
Checkpoint risky@before-migration saved in <span class="t-ok">151 ms</span>

<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft exec risky -- rm -rf src node_modules</span>
<span class="t-err">error</span> vitest: command not found (1,506 files deleted)

<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft rewind risky before-migration</span>
Saved current state as <span class="t-warn">pre-rewind-1</span>
Rewound risky to before-migration in <span class="t-ok">27 ms</span> (shell inode preserved)
<span class="t-ok">ok</span> npx vitest run: 4/4 passed`,
    },
    preview: {
      header: "ocean-graft serve --on-demand",
      title: "Keep every preview URL live at 3.3 MiB",
      body: "Run four dev servers side by side on dedicated ports. ocean-graft reap stops idle servers while a small TCP relay holds each port and wakes the app on the next HTTP request.",
      m1Label: "Idle RAM after reap",
      m1Val: "630 MiB down to 10 MiB, 98.4% less",
      m2Label: "HTTP wake latency",
      m2Val: "339 to 430 ms cold, 0.8 ms warm",
      term: `<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft serve tags --on-demand -- npm start</span>
Started tags/web behind gateway on <span class="t-ok">http://localhost:4110</span>

<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft reap --idle 15m</span>
Stopped 3 idle service(s), freeing about <span class="t-ok">619 MB</span>
<span class="t-dim">tags  web  4110  asleep (on demand)   3.3 MB gateway</span>

<span class="t-prompt">$</span> <span class="t-cmd">curl -s http://localhost:4110/notes?tag=shopping</span>
<span class="t-ok">HTTP/1.1 200 OK</span> <span class="t-dim">woke server on demand in 339 ms</span>`,
    },
    land: {
      header: "ocean-graft api land",
      title: "Land only tested, non-clobbering commits",
      body: "Rebases onto your branch, runs tests through the machine-wide CPU slot queue to prevent OOM thrash, refuses to overwrite untracked or ignored files like .env, and fast-forwards without force-pushing.",
      m1Label: "Peak RSS with --slots 2",
      m1Val: "2,102 MB down to 556 MB, 73.6% less",
      m2Label: "Merge policy",
      m2Val: "--ff-only, no force-push",
      term: `<span class="t-prompt">$</span> <span class="t-cmd">ocean-graft api land '{"session":"fix-limit","commit_message":"fix: paging limit"}'</span>
{
  "status": "<span class="t-ok">landed</span>",
  "target": "main",
  "commits": 1,
  "tests": { "command": "npm test", "passed": <span class="t-ok">true</span>, "duration_ms": 425 },
  "message": "landed 1 commit(s) on main and updated the working tree"
}`,
    },
  };

  const tabBtns = Array.from(document.querySelectorAll("[data-specimen]"));
  const heroRows = Array.from(document.querySelectorAll("[data-hero-row]"));
  const headEl = document.getElementById("spec-head");
  const termEl = document.getElementById("spec-term");
  const titleEl = document.getElementById("spec-title");
  const bodyEl = document.getElementById("spec-body");
  const m1lEl = document.getElementById("spec-m1-l");
  const m1vEl = document.getElementById("spec-m1-v");
  const m2lEl = document.getElementById("spec-m2-l");
  const m2vEl = document.getElementById("spec-m2-v");

  function selectSpecimen(key) {
    const s = specimens[key];
    if (!s) return;
    document.documentElement.setAttribute("data-mood", key);
    tabBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-specimen") === key));
    });
    heroRows.forEach((r) => {
      r.classList.toggle("on", r.getAttribute("data-hero-row") === key);
    });
    if (headEl) headEl.textContent = s.header;
    if (termEl) termEl.innerHTML = s.term;
    if (titleEl) titleEl.textContent = s.title;
    if (bodyEl) bodyEl.textContent = s.body;
    if (m1lEl) m1lEl.textContent = s.m1Label;
    if (m1vEl) m1vEl.textContent = s.m1Val;
    if (m2lEl) m2lEl.textContent = s.m2Label;
    if (m2vEl) m2vEl.textContent = s.m2Val;
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => selectSpecimen(btn.getAttribute("data-specimen")));
  });
  heroRows.forEach((r) => {
    r.addEventListener("click", () => selectSpecimen(r.getAttribute("data-hero-row")));
  });

  // 4. Progressive enhancement for pre-rendered 33-command reference
  const cmdListEl = document.getElementById("cmd-list");
  const cmdCountEl = document.getElementById("cmd-count");
  const cmdSearchEl = document.getElementById("cmd-search");
  const toggleAllBtn = document.getElementById("cmd-toggle-all");
  const filterBtns = Array.from(document.querySelectorAll("[data-filter]"));

  if (cmdListEl) {
    const cmdItems = Array.from(cmdListEl.querySelectorAll(".cmd-item"));
    let activeCat = "all";
    let allExpanded = false;

    cmdItems.forEach((item) => {
      item.addEventListener("toggle", () => {
        const chev = item.querySelector(".cmd-chevron");
        if (chev) chev.textContent = item.open ? "−" : "+";
      });
    });

    cmdListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-copy-raw]");
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      copyText(btn.getAttribute("data-copy-raw"), btn, btn.previousElementSibling);
    });

    function applyCommandFilter() {
      const q = (cmdSearchEl ? cmdSearchEl.value : "").trim().toLowerCase();
      let visibleCmds = 0;
      let visibleCases = 0;
      cmdItems.forEach((item) => {
        const catOk = activeCat === "all" || item.getAttribute("data-cat") === activeCat;
        const qOk = !q || item.getAttribute("data-search").includes(q);
        const show = catOk && qOk;
        item.hidden = !show;
        if (show) {
          visibleCmds += 1;
          visibleCases += Number(item.getAttribute("data-cases") || "0");
          if (q) item.open = true;
        }
      });
      if (cmdCountEl) {
        cmdCountEl.textContent =
          visibleCmds === 0
            ? "No matching commands."
            : `Showing ${visibleCmds} of ${cmdItems.length} commands and ${visibleCases} validated use cases.`;
      }
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.getAttribute("data-filter");
        filterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        applyCommandFilter();
      });
    });

    if (cmdSearchEl) {
      cmdSearchEl.addEventListener("input", applyCommandFilter);
    }

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener("click", () => {
        allExpanded = !allExpanded;
        cmdItems.forEach((item) => {
          if (!item.hidden) item.open = allExpanded;
        });
        toggleAllBtn.textContent = allExpanded ? "Collapse all" : "Expand all";
      });
    }
  }
})();
