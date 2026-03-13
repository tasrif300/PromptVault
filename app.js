/* ═══════════════════════════════════════════════════════════════
   PromptVault — app.js  v3.0
   ✦ Mobile bottom nav  +  Desktop sidebar navigation
   ✦ Dual grid rendering (mobile list + desktop grid)
   ✦ All original features preserved
   ═══════════════════════════════════════════════════════════════ */

// ── Category config ─────────────────────────────────────────────
const CAT_CONFIG = {
  "Coding":           { color: "#3B82F6", emoji: "💻" },
  "Study":            { color: "#10B981", emoji: "📚" },
  "Content Writing":  { color: "#EC4899", emoji: "✍️"  },
  "Business":         { color: "#8B5CF6", emoji: "💼" },
  "Marketing":        { color: "#EF4444", emoji: "📣" },
  "Productivity":     { color: "#F97316", emoji: "⚡" },
  "Career / Resume":  { color: "#14B8A6", emoji: "🏆" },
  "Image Generation": { color: "#F59E0B", emoji: "🎨" },
  "Social Media":     { color: "#EC4899", emoji: "📱" },
  "SEO":              { color: "#06B6D4", emoji: "🔍" },
  "Freelancing":      { color: "#A78BFA", emoji: "💰" },
  "Education":        { color: "#34D399", emoji: "🎓" },
};

// ── State ────────────────────────────────────────────────────────
let savedIds  = JSON.parse(localStorage.getItem("pv_saved") || "[]");
let isDark    = localStorage.getItem("pv_dark") !== "light";
let activecat = "all";
let prevPage  = "home";
let detailId  = null;

// ── Safety guard ─────────────────────────────────────────────────
if (typeof prompts === "undefined" || !Array.isArray(prompts)) {
  console.error("PromptVault: prompts.js not loaded correctly!");
  window.prompts = [];
}

const PROMPTS = prompts.map((p, i) => ({
  id:       i + 1,
  title:    p.title    || "Untitled",
  category: p.category || "General",
  desc:     p.desc     || (p.category + " prompt — " + p.title + "."),
  prompt:   p.prompt   || "",
  tips:     p.tips     || [],
}));

const CATEGORIES = (() => {
  const seen = new Set();
  const cats = [{ id: "all", label: "All", emoji: "✨", color: "#6366F1" }];
  PROMPTS.forEach(p => {
    if (!seen.has(p.category)) {
      seen.add(p.category);
      const cfg = CAT_CONFIG[p.category] || { color: "#6366F1", emoji: "🔖" };
      cats.push({ id: p.category, label: p.category, emoji: cfg.emoji, color: cfg.color });
    }
  });
  return cats;
})();

// ── Helpers ──────────────────────────────────────────────────────
function isDesk()       { return window.innerWidth >= 768; }
function catColor(cat)  { return (CAT_CONFIG[cat] || {}).color || "#6366F1"; }
function catEmoji(cat)  { return (CAT_CONFIG[cat] || {}).emoji || "🔖"; }
function saveState()    { localStorage.setItem("pv_saved", JSON.stringify(savedIds)); }

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateCounts() {
  // Mobile counts
  var tc  = document.getElementById("total-count");
  var sh  = document.getElementById("saved-count-hero");
  var cc  = document.getElementById("cat-count");
  if (tc) tc.textContent = PROMPTS.length;
  if (sh) sh.textContent = savedIds.length;
  if (cc) cc.textContent = CATEGORIES.length - 1;

  // Desktop counts
  var td = document.getElementById("total-count-desk");
  var sd = document.getElementById("saved-count-desk");
  if (td) td.textContent = PROMPTS.length;
  if (sd) sd.textContent = savedIds.length;

  // Settings + saved badge
  var ss  = document.getElementById("saved-count-settings");
  var st  = document.getElementById("settings-total");
  var sb  = document.getElementById("saved-count-badge");
  if (ss) ss.textContent = savedIds.length + " prompts saved";
  if (st) st.textContent = PROMPTS.length;
  if (sb) sb.textContent = savedIds.length + " saved";
}

// ── Theme ─────────────────────────────────────────────────────────
function applyTheme() {
  document.body.setAttribute("data-theme", isDark ? "dark" : "light");
  // Sync all toggle buttons
  ["dark-toggle", "dark-toggle-desk"].forEach(function(id) {
    var tog = document.getElementById(id);
    if (tog) isDark ? tog.classList.add("on") : tog.classList.remove("on");
  });
}

function toggleDark() {
  isDark = !isDark;
  localStorage.setItem("pv_dark", isDark ? "dark" : "light");
  applyTheme();
}

// ── Navigation ────────────────────────────────────────────────────
function showPage(name) {
  document.querySelectorAll(".page").forEach(function(p) { p.classList.remove("active"); });
  var pg = document.getElementById("page-" + name);
  if (pg) pg.classList.add("active");

  // Mobile nav
  document.querySelectorAll(".nav-item").forEach(function(n) { n.classList.remove("active"); });
  var nav = document.getElementById("nav-" + name);
  if (nav) nav.classList.add("active");

  if (name === "saved")    renderSaved();
  if (name === "settings") updateCounts();
  window.scrollTo(0, 0);
}

// Desktop sidebar navigation
function deskNav(name) {
  showPage(name);
  // Highlight sidebar nav
  document.querySelectorAll(".sidebar-nav-item").forEach(function(b) { b.classList.remove("active"); });
  var btn = document.getElementById("snav-" + name);
  if (btn) btn.classList.add("active");
  // Clear category selection
  document.querySelectorAll(".sidebar-cat-btn").forEach(function(b) { b.classList.remove("active"); });
}

function goHome()     { isDesk() ? deskNav("home") : showPage("home"); }
function goSettings() { isDesk() ? deskNav("settings") : showPage("settings"); }
function goBack() {
  var dest = prevPage === "category" ? "category" : "home";
  if (isDesk()) {
    if (dest === "category") {
      showPage("category");
    } else {
      deskNav("home");
    }
  } else {
    showPage(dest);
  }
}

// ── Sidebar category builder ──────────────────────────────────────
function buildSidebarCats() {
  var container = document.getElementById("sidebar-cats");
  if (!container) return;

  var catCounts = {};
  PROMPTS.forEach(function(p) {
    catCounts[p.category] = (catCounts[p.category] || 0) + 1;
  });

  container.innerHTML = CATEGORIES.map(function(c) {
    var count = c.id === "all" ? PROMPTS.length : (catCounts[c.id] || 0);
    return '<button class="sidebar-cat-btn ' + (c.id === activecat ? 'active' : '') + '" ' +
      'onclick="deskFilterCat(\'' + c.id.replace(/'/g, "\\'") + '\', this)">' +
      '<span style="font-size:15px">' + c.emoji + '</span>' +
      escHtml(c.label) +
      '<span class="cat-count-badge">' + count + '</span>' +
      '</button>';
  }).join("");
}

function deskFilterCat(id, el) {
  activecat = id;
  document.querySelectorAll(".sidebar-cat-btn").forEach(function(b) { b.classList.remove("active"); });
  if (el) el.classList.add("active");
  document.querySelectorAll(".sidebar-nav-item").forEach(function(b) { b.classList.remove("active"); });

  if (id === "all") {
    deskNav("home");
    return;
  }

  var cat      = CATEGORIES.find(function(c) { return c.id === id; });
  var filtered = PROMPTS.filter(function(p) { return p.category === id; });

  document.getElementById("cat-page-title").textContent = cat ? cat.label : id;
  document.getElementById("cat-page-emoji").textContent = cat ? cat.emoji : "🔖";
  document.getElementById("cat-page-name").textContent  = (cat ? cat.label : id) + " Prompts";
  document.getElementById("cat-page-count").textContent = filtered.length + " prompts available";

  // Desktop grid
  var dg = document.getElementById("desk-cat-grid");
  if (dg) dg.innerHTML = filtered.map(function(p, i) { return cardHTML(p, i); }).join("");
  // Mobile grid
  var mg = document.getElementById("cat-grid");
  if (mg) mg.innerHTML = filtered.map(function(p, i) { return cardHTML(p, i); }).join("");

  prevPage = "home";
  showPage("category");
}

// ── Mobile category pills ─────────────────────────────────────────
function renderCategoryPills() {
  var scroll = document.getElementById("cats-scroll");
  if (!scroll) return;
  scroll.innerHTML = CATEGORIES.map(function(c) {
    return '<button class="cat-pill ' + (c.id === "all" ? "active" : "") + '" ' +
      'onclick="filterByCategory(\'' + c.id.replace(/'/g, "\\'") + '\', this)">' +
      '<span class="cat-emoji">' + c.emoji + '</span>' + c.label +
      '</button>';
  }).join("");
}

function filterByCategory(id, el) {
  activecat = id;
  document.querySelectorAll(".cat-pill").forEach(function(p) { p.classList.remove("active"); });
  if (el) el.classList.add("active");

  if (id === "all") { renderPopularPrompts(); return; }

  var cat      = CATEGORIES.find(function(c) { return c.id === id; });
  var filtered = PROMPTS.filter(function(p) { return p.category === id; });

  document.getElementById("cat-page-title").textContent = cat ? cat.label : id;
  document.getElementById("cat-page-emoji").textContent = cat ? cat.emoji : "🔖";
  document.getElementById("cat-page-name").textContent  = (cat ? cat.label : id) + " Prompts";
  document.getElementById("cat-page-count").textContent = filtered.length + " prompts available";
  document.getElementById("cat-grid").innerHTML = filtered.map(function(p, i) { return cardHTML(p, i); }).join("");

  prevPage = "home";
  showPage("category");
}

// ── Card HTML ─────────────────────────────────────────────────────
function cardHTML(p, animDelay) {
  if (animDelay === undefined) animDelay = 0;
  var color   = catColor(p.category);
  var emoji   = catEmoji(p.category);
  var isSaved = savedIds.includes(p.id);
  var num     = String(p.num || p.id).padStart(3, "0");

  return '<div class="prompt-card" style="animation-delay:' + (animDelay * 40) + 'ms" onclick="openDetail(' + p.id + ')">' +
    '<div class="card-number">#' + num + '</div>' +
    '<div class="card-top">' +
      '<div class="card-title">' + escHtml(p.title) + '</div>' +
    '</div>' +
    '<span class="card-badge" style="background:' + color + '22;color:' + color + '">' + emoji + ' ' + p.category + '</span>' +
    '<div class="card-desc" style="margin-top:6px">' + escHtml(p.desc) + '</div>' +
    '<div class="card-preview">' + escHtml(p.prompt.slice(0, 110)) + '…</div>' +
    '<div class="card-actions" onclick="event.stopPropagation()">' +
      '<button class="btn btn-copy" onclick="copyPrompt(' + p.id + ', this)">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
        'Copy' +
      '</button>' +
      '<button class="btn btn-save ' + (isSaved ? "saved" : "") + '" onclick="toggleSave(' + p.id + ', this)">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="' + (isSaved ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2.5"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>' +
        '<span>' + (isSaved ? " Saved" : " Save") + '</span>' +
      '</button>' +
    '</div>' +
  '</div>';
}

// ── Popular / home prompts ────────────────────────────────────────
function renderPopularPrompts() {
  var popular = PROMPTS.filter(function(_, i) { return i % 5 === 0; }).slice(0, 12);
  var html    = popular.map(function(p, i) { return cardHTML(p, i); }).join("");

  var mg = document.getElementById("popular-grid");
  if (mg) mg.innerHTML = html;
  var dg = document.getElementById("desk-popular-grid");
  if (dg) dg.innerHTML = html;
}

function showAllPrompts() {
  prevPage = "home";
  document.getElementById("cat-page-title").textContent = "All Prompts";
  document.getElementById("cat-page-emoji").textContent = "✨";
  document.getElementById("cat-page-name").textContent  = "All Prompts";
  document.getElementById("cat-page-count").textContent = PROMPTS.length + " prompts available";

  var html = PROMPTS.map(function(p, i) { return cardHTML(p, i); }).join("");
  var mg   = document.getElementById("cat-grid");
  var dg   = document.getElementById("desk-cat-grid");
  if (mg) mg.innerHTML = html;
  if (dg) dg.innerHTML = html;

  if (isDesk()) {
    showPage("category");
    document.querySelectorAll(".sidebar-nav-item").forEach(function(b) { b.classList.remove("active"); });
  } else {
    showPage("category");
  }
}

// ── Search ────────────────────────────────────────────────────────
var searchTimer;
function onSearch(val, mode) {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function() { doSearch(val, mode || "mobile"); }, 160);
}

function doSearch(val, mode) {
  var q             = val.trim().toLowerCase();
  var browseWrap    = document.getElementById("browse-wrap");
  var resultsWrap   = document.getElementById("search-results-wrap");
  var mobileInput   = document.getElementById("search-input");
  var deskInput     = document.getElementById("desk-search-input");

  // Sync both inputs
  if (mobileInput && mobileInput.value !== val) mobileInput.value = val;
  if (deskInput   && deskInput.value   !== val) deskInput.value   = val;

  if (!q) {
    browseWrap.style.display  = "";
    resultsWrap.style.display = "none";
    return;
  }
  browseWrap.style.display  = "none";
  resultsWrap.style.display = "";

  var results = PROMPTS.filter(function(p) {
    return p.title.toLowerCase().includes(q)    ||
           p.category.toLowerCase().includes(q) ||
           p.desc.toLowerCase().includes(q)     ||
           p.prompt.toLowerCase().includes(q);
  });

  var info = results.length > 0
    ? results.length + ' result' + (results.length !== 1 ? 's' : '') + ' for "' + val + '"'
    : 'No results for "' + val + '"';
  document.getElementById("search-results-info").textContent = info;

  var html = results.length > 0
    ? results.map(function(p, i) { return cardHTML(p, i); }).join("")
    : '<div style="text-align:center;padding:40px 16px;color:var(--muted)"><div style="font-size:38px;margin-bottom:10px">🔍</div><div>Try: <em>youtube</em>, <em>resume</em>, <em>python</em>…</div></div>';

  var mg = document.getElementById("search-results-grid");
  var dg = document.getElementById("desk-search-results-grid");
  if (mg) mg.innerHTML = html;
  if (dg) dg.innerHTML = html;
}

// ── Copy prompt ───────────────────────────────────────────────────
function copyPrompt(id, btn) {
  var p = PROMPTS.find(function(x) { return x.id === id; });
  if (!p) return;
  navigator.clipboard.writeText(p.prompt).catch(function() {
    var el = document.createElement("textarea");
    el.value = p.prompt; document.body.appendChild(el); el.select();
    document.execCommand("copy"); document.body.removeChild(el);
  });
  showToast("✓ Prompt Copied!", false);
  if (btn) {
    var orig = btn.innerHTML;
    btn.textContent = "✓ Copied!";
    setTimeout(function() { btn.innerHTML = orig; }, 1800);
  }
}

// ── Save / unsave ─────────────────────────────────────────────────
function toggleSave(id, btn) {
  var wasSaved = savedIds.includes(id);
  if (wasSaved) {
    savedIds = savedIds.filter(function(x) { return x !== id; });
    showToast("Removed from saved", true);
  } else {
    savedIds.push(id);
    showToast("🔖 Prompt Saved!", true);
  }
  if (btn) {
    var isSavedNow = !wasSaved;
    var svg  = btn.querySelector("svg");
    var span = btn.querySelector("span");
    if (isSavedNow) {
      btn.classList.add("saved");
      if (svg)  svg.setAttribute("fill", "currentColor");
      if (span) span.textContent = " Saved";
    } else {
      btn.classList.remove("saved");
      if (svg)  svg.setAttribute("fill", "none");
      if (span) span.textContent = " Save";
    }
  }
  saveState();
  updateCounts();
}

// ── Detail page ───────────────────────────────────────────────────
function openDetail(id) {
  var p = PROMPTS.find(function(x) { return x.id === id; });
  if (!p) return;
  detailId = id;

  var color = catColor(p.category);
  var emoji = catEmoji(p.category);
  var num   = String(p.num || p.id).padStart(3, "0");

  var badge = document.getElementById("detail-badge");
  badge.textContent = emoji + " " + p.category;
  badge.style.cssText = "background:" + color + "22;color:" + color;
  document.getElementById("detail-num").textContent   = "#" + num;
  document.getElementById("detail-title").textContent = p.title;
  document.getElementById("detail-desc").textContent  = p.desc;
  document.getElementById("detail-prompt").textContent = p.prompt;
  document.getElementById("detail-hero").style.background =
    "linear-gradient(135deg, " + color + "18 0%, " + color + "08 100%)";

  var saveBtn = document.getElementById("detail-save-btn");
  var isSaved = savedIds.includes(id);
  saveBtn.className = "btn btn-lg btn-save-lg" + (isSaved ? " saved" : "");
  saveBtn.querySelector("svg").setAttribute("fill", isSaved ? "currentColor" : "none");

  document.getElementById("detail-tips").innerHTML =
    (p.tips && p.tips.length)
      ? p.tips.map(function(t) { return '<span class="tip-chip">💡 ' + escHtml(t) + '</span>'; }).join("")
      : '<span class="tip-chip">💡 Replace [brackets] with your actual content</span>' +
        '<span class="tip-chip">💡 Works great with ChatGPT, Gemini & Claude</span>' +
        '<span class="tip-chip">💡 Be specific for better results</span>';

  prevPage = document.querySelector(".page.active")?.id?.replace("page-", "") || "home";
  document.querySelectorAll(".page").forEach(function(pg) { pg.classList.remove("active"); });
  document.getElementById("page-detail").classList.add("active");
  window.scrollTo(0, 0);
}

function copyDetailPrompt() {
  var p = PROMPTS.find(function(x) { return x.id === detailId; });
  if (!p) return;
  navigator.clipboard.writeText(p.prompt).catch(function() {
    var el = document.createElement("textarea");
    el.value = p.prompt; document.body.appendChild(el); el.select();
    document.execCommand("copy"); document.body.removeChild(el);
  });
  var btn  = document.getElementById("detail-copy-btn");
  var orig = btn.innerHTML;
  btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Copied!';
  btn.style.background = "var(--green)";
  showToast("✓ Prompt Copied!", false);
  setTimeout(function() { btn.innerHTML = orig; btn.style.background = ""; }, 2000);
}

function saveDetailPrompt() {
  var btn  = document.getElementById("detail-save-btn");
  var icon = btn.querySelector("svg");
  if (savedIds.includes(detailId)) {
    savedIds = savedIds.filter(function(x) { return x !== detailId; });
    btn.classList.remove("saved"); icon.setAttribute("fill", "none");
    showToast("Removed from saved", true);
  } else {
    savedIds.push(detailId);
    btn.classList.add("saved"); icon.setAttribute("fill", "currentColor");
    showToast("🔖 Saved!", true);
  }
  saveState(); updateCounts();
}

function sharePrompt() {
  var p = PROMPTS.find(function(x) { return x.id === detailId; });
  if (!p) return;
  if (navigator.share) {
    navigator.share({ title: p.title, text: p.prompt });
  } else {
    copyDetailPrompt();
  }
}

// ── Saved page ────────────────────────────────────────────────────
function renderSaved() {
  var mlist = document.getElementById("saved-list");
  var dlist = document.getElementById("desk-saved-list");

  if (savedIds.length === 0) {
    var empty = '<div class="empty-state"><div class="empty-icon">🔖</div>' +
      '<div class="empty-title">No saved prompts yet</div>' +
      '<div class="empty-sub">Tap Save on any prompt to bookmark it here.</div></div>';
    if (mlist) mlist.innerHTML = empty;
    if (dlist) dlist.innerHTML = empty;
    return;
  }
  var saved = PROMPTS.filter(function(p) { return savedIds.includes(p.id); });
  var html  = '<div class="cards-grid">' + saved.map(function(p, i) { return cardHTML(p, i); }).join("") + '</div>';
  if (mlist) mlist.innerHTML = html;
  if (dlist) dlist.innerHTML = html;
  updateCounts();
}

// ── Settings ──────────────────────────────────────────────────────
function clearSaved() {
  if (savedIds.length === 0) { showToast("Nothing to clear", false); return; }
  savedIds = []; saveState(); updateCounts();
  showToast("Saved prompts cleared", true);
  var mlist = document.getElementById("saved-list");
  var dlist = document.getElementById("desk-saved-list");
  var empty = '<div class="empty-state"><div class="empty-icon">🔖</div>' +
    '<div class="empty-title">No saved prompts yet</div>' +
    '<div class="empty-sub">Tap Save on any prompt to bookmark it here.</div></div>';
  if (mlist) mlist.innerHTML = empty;
  if (dlist) dlist.innerHTML = empty;
}

// ── Toast ─────────────────────────────────────────────────────────
function showToast(msg, isSave) {
  var t = document.getElementById("toast");
  t.textContent = msg;
  t.className   = "toast" + (isSave ? " save-toast" : "") + " show";
  setTimeout(function() { t.classList.remove("show"); }, 2200);
}

// ── INIT ──────────────────────────────────────────────────────────
function init() {
  applyTheme();
  renderCategoryPills();  // mobile pills
  buildSidebarCats();     // desktop sidebar
  renderPopularPrompts(); // both grids
  updateCounts();

  // Show desktop header on desktop
  if (isDesk()) {
    var dh = document.getElementById("desk-header");
    if (dh) dh.style.display = "flex";
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

// Re-check on resize
window.addEventListener("resize", function() {
  var dh = document.getElementById("desk-header");
  if (dh) dh.style.display = isDesk() ? "flex" : "none";
});