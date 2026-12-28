/**
 * search.js — Client-side site search modal.
 *
 * Why JS is needed:
 *   This is a static site with no backend search endpoint. Zola builds a
 *   static elasticlunr index (`search_index.en.js`), which must be queried in
 *   the browser. Both the index (~1.4 MB raw / ~350 KB gzip) and the post-date
 *   map (`/search-meta/`) are lazy-loaded only when the user opens Search
 *   (`/` or Ctrl/Cmd+K), so regular page loads pay zero search overhead.
 */
(() => {
  const MAX_RESULTS = 12;
  const SNIPPET_LEAD_CHARS = 50;
  const SNIPPET_LENGTH = 165;

  const modal = document.getElementById("search-modal");
  const input = document.getElementById("search-input");
  const resultsEl = document.getElementById("search-results");
  const openBtn = document.getElementById("search-btn");
  const closeBtn = document.getElementById("search-close");
  if (!modal || !input || !resultsEl || !openBtn || !closeBtn) return;

  const currentScript = document.currentScript || document.querySelector("script[data-base-url]");
  const baseUrl = ((currentScript && currentScript.dataset.baseUrl) || "/").replace(/\/$/, "");

  let index = null;
  let datesMap = {};
  let loadPromise = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function ensureLoaded() {
    if (loadPromise) return loadPromise;

    const datesReq = fetch(`${baseUrl}/search-meta/`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => { datesMap = data || {}; })
      .catch(() => {});

    const indexReq = loadScript(`${baseUrl}/elasticlunr.min.js`)
      .then(() => loadScript(`${baseUrl}/search_index.en.js`))
      .then(() => { index = elasticlunr.Index.load(window.searchIndex); });

    loadPromise = Promise.all([datesReq, indexReq]).catch(() => {
      loadPromise = null;
      resultsEl.innerHTML = '<li class="search-empty">Failed to load search index.</li>';
    });
    return loadPromise;
  }

  function openSearch() {
    modal.classList.add("open");
    input.focus();
    if (!index) {
      resultsEl.innerHTML = '<li class="search-empty">Loading search index…</li>';
    }
    ensureLoaded().then(() => {
      if (!index) return;
      const q = input.value.trim();
      if (q) renderResults(q);
      else resultsEl.innerHTML = "";
    });
  }

  function closeSearch() {
    modal.classList.remove("open");
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function buildSnippet(doc, query) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const body = (doc.body || doc.description || "").replace(/\s+/g, " ").trim();
    if (!body) return "";

    const lower = body.toLowerCase();
    let pos = -1;
    for (const term of terms) {
      pos = lower.indexOf(term);
      if (pos !== -1) break;
    }

    const start = pos > SNIPPET_LEAD_CHARS ? pos - SNIPPET_LEAD_CHARS : 0;
    const end = Math.min(body.length, start + SNIPPET_LENGTH);
    const slice = (start > 0 ? "…" : "") + body.slice(start, end) + (end < body.length ? "…" : "");
    const escaped = escapeHtml(slice);

    // Highlight all terms in a single pass so later terms cannot match inside <mark> tags.
    const highlightTerms = terms
      .filter((t) => t.length >= 2)
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!highlightTerms.length) return escaped;

    const pattern = new RegExp(`(${highlightTerms.join("|")})`, "gi");
    return escaped.replace(pattern, "<mark>$1</mark>");
  }

  function renderResults(query) {
    if (!index || !query) {
      resultsEl.innerHTML = "";
      return;
    }

    const hits = index.search(query, { expand: true }).slice(0, MAX_RESULTS);
    if (!hits.length) {
      resultsEl.innerHTML = '<li class="search-empty">No results found.</li>';
      return;
    }

    resultsEl.innerHTML = hits.map((hit) => {
      const doc = index.documentStore.getDoc(hit.ref);
      const href = hit.ref;
      const title = doc.title || href;
      const date = datesMap[href] || "";
      const snippet = buildSnippet(doc, query);

      return `<li><a href="${escapeHtml(href)}">` +
        `<span class="search-result-head">` +
          `<span class="search-result-title">${escapeHtml(title)}</span>` +
          (date ? `<span class="search-result-date">${escapeHtml(date)}</span>` : "") +
        `</span>` +
        (snippet ? `<span class="search-result-snippet">${snippet}</span>` : "") +
      `</a></li>`;
    }).join("");
  }

  openBtn.addEventListener("click", openSearch);
  closeBtn.addEventListener("click", closeSearch);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeSearch();
  });

  input.addEventListener("input", () => {
    const q = input.value.trim();
    if (!index) {
      if (q) resultsEl.innerHTML = '<li class="search-empty">Loading search index…</li>';
      ensureLoaded().then(() => {
        if (index) renderResults(input.value.trim());
      });
    } else {
      renderResults(q);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closeSearch();
    } else if (
      (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) &&
      document.activeElement.tagName !== "INPUT" &&
      document.activeElement.tagName !== "TEXTAREA"
    ) {
      e.preventDefault();
      openSearch();
    }
  });
})();
