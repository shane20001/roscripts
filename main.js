// ===========================================================
// roscripts — main.js
// Reads data/scripts.json and renders the whole library.
// To add a script: edit data/scripts.json (see admin.html / README).
// ===========================================================

const DATA_URL = "data/scripts.json";

const grid = document.getElementById("scriptGrid");
const searchInput = document.getElementById("searchInput");
const gameFilter = document.getElementById("gameFilter");
const resultCount = document.getElementById("resultCount");
const statCount = document.getElementById("statCount");
const statGames = document.getElementById("statGames");
const statVerified = document.getElementById("statVerified");

let ALL_SCRIPTS = [];

async function loadScripts() {
  try {
    const res = await fetch(DATA_URL, { cache: "no-store" });
    if (!res.ok) throw new Error("bad response");
    ALL_SCRIPTS = await res.json();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">
      couldn't load data/scripts.json — if you're viewing this file directly,
      run a local server (e.g. <code>python3 -m http.server</code>) instead of opening index.html directly.
    </div>`;
    return;
  }
  populateGameFilter();
  renderStats();
  render();
}

function populateGameFilter() {
  const games = [...new Set(ALL_SCRIPTS.map(s => s.game))].sort();
  for (const game of games) {
    const opt = document.createElement("option");
    opt.value = game;
    opt.textContent = game;
    gameFilter.appendChild(opt);
  }
}

function renderStats() {
  const games = new Set(ALL_SCRIPTS.map(s => s.game)).size;
  const verified = ALL_SCRIPTS.filter(s => s.verified).length;
  statCount.textContent = ALL_SCRIPTS.length;
  statGames.textContent = games;
  statVerified.textContent = verified;
}

function matchesQuery(script, query) {
  if (!query) return true;
  const haystack = [script.name, script.game, script.description, ...(script.tags || [])]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function render() {
  const query = searchInput.value.trim();
  const game = gameFilter.value;

  const filtered = ALL_SCRIPTS.filter(s => {
    const gameOk = game === "all" || s.game === game;
    return gameOk && matchesQuery(s, query);
  });

  resultCount.textContent = `${filtered.length} of ${ALL_SCRIPTS.length}`;

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state">no scripts match "${escapeHtml(query)}" — try a different search or game.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(cardTemplate).join("");

  grid.querySelectorAll(".copy-btn").forEach(btn => {
    btn.addEventListener("click", () => copyScript(btn));
  });
}

function cardTemplate(s) {
  return `
    <article class="card">
      <div class="card-bar">
        <span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span>
        <span class="card-game">${escapeHtml(s.game)}</span>
        ${s.verified ? `
          <span class="badge-verified" title="Verified working">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>
            verified
          </span>` : ""}
      </div>
      <div class="card-body">
        <h3 class="card-name">${escapeHtml(s.name)}</h3>
        <p class="card-desc">${escapeHtml(s.description)}</p>
        <div class="card-tags">
          ${(s.tags || []).map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join("")}
        </div>
        ${s.updated ? `<span class="card-updated">updated ${escapeHtml(s.updated)}</span>` : ""}
        <button class="copy-btn" data-id="${escapeHtml(s.id)}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>
          <span class="copy-label">Copy script</span>
        </button>
      </div>
    </article>
  `;
}

async function copyScript(btn) {
  const id = btn.dataset.id;
  const script = ALL_SCRIPTS.find(s => s.id === id);
  if (!script) return;

  try {
    await navigator.clipboard.writeText(script.code);
  } catch (err) {
    // clipboard API unavailable (e.g. insecure context) — fall back
    const ta = document.createElement("textarea");
    ta.value = script.code;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  const label = btn.querySelector(".copy-label");
  const original = label.textContent;
  btn.classList.add("copied");
  label.textContent = "Copied ✓";
  setTimeout(() => {
    btn.classList.remove("copied");
    label.textContent = original;
  }, 1600);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

searchInput.addEventListener("input", render);
gameFilter.addEventListener("change", render);

// --- hero terminal typing effect ---
function typeLine(el, text, speed = 32) {
  let i = 0;
  el.textContent = "";
  const timer = setInterval(() => {
    el.textContent += text[i];
    i++;
    if (i >= text.length) clearInterval(timer);
  }, speed);
}

window.addEventListener("DOMContentLoaded", () => {
  const typedLine = document.getElementById("typedLine");
  if (typedLine) {
    setTimeout(() => typeLine(typedLine, "clipboard ready. paste into your executor."), 500);
  }
  loadScripts();
});
