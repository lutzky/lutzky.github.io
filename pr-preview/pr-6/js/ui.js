/**
 * ui.js — Progressive UI enhancements for lutzky.net.
 *
 * Goal: keep JS minimal; every section here exists only because HTML/CSS alone
 * cannot express the behavior:
 *   1. Theme toggle: persists light/dark choice in localStorage and swaps
 *      Zola's separate giallo-light/giallo-dark stylesheets.
 *   2. Mobile menu: toggles aria-expanded and closes the drawer on link click.
 *   3. Auto-hiding header + full-bleed hero transparency: CSS has no
 *      scroll-direction selector or hero-bottom intersection trigger.
 *   4. Code block chrome: Giallo outputs bare <pre><code data-lang="...">;
 *      wrapping it adds the language badge/icon and Clipboard API Copy button.
 *   5. Floating TOC scroll-spy: IntersectionObserver highlights the active
 *      heading as the reader scrolls.
 *   6. Image lightbox: opens full-resolution `data-full` images in a modal
 *      with locked background scroll and an "Open full size" link.
 *   7. Footnote popovers: lets readers view short footnotes inline without
 *      losing their scroll position.
 *   8. Footnote/anchor highlight: pulses the jumped-to target until actual
 *      user input (wheel/touch/key), without being cancelled by smooth-scroll.
 */
(() => {
  const HEADER_HIDE_AFTER_PX = 90;     // Scroll distance before header may auto-hide
  const HEADER_SCROLL_DELTA_PX = 4;    // Ignore tiny trackpad jitter
  const COPY_FEEDBACK_MS = 1600;       // Duration to show "Copied!" on code blocks
  const POPOVER_VIEWPORT_PAD_PX = 12;  // Minimum gap from viewport edge for popovers
  const POPOVER_GAP_PX = 8;            // Gap between footnote number and popover
  const FLASH_MAX_DURATION_MS = 8000;  // Fallback timeout for anchor pulse highlight
  const INITIAL_HASH_DELAY_MS = 100;   // Allow initial load scroll before pulsing

  // 1. Theme toggle
  const themeBtn = document.getElementById("theme-toggle");
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
    const light = document.getElementById("giallo-light");
    const dark = document.getElementById("giallo-dark");
    if (light) light.disabled = theme === "dark";
    if (dark) dark.disabled = theme !== "dark";
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
  }

  // 2. Mobile hamburger menu
  const menuBtn = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", () => {
      const isOpen = mobileNav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    });
    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 3. Auto-hiding sticky header + transparent state over full-bleed hero
  const header = document.getElementById("site-header");
  const fullbleedHero = document.querySelector(".fullbleed-hero");
  let lastY = window.scrollY;
  let ticking = false;

  function updateHeader() {
    const y = window.scrollY;
    if (fullbleedHero) {
      const heroBottom = fullbleedHero.offsetTop + fullbleedHero.offsetHeight - header.offsetHeight;
      header.classList.toggle("header-scrolled", y >= heroBottom);
    }
    const menuOpen = Boolean(mobileNav && mobileNav.classList.contains("open"));
    if (!menuOpen && y > HEADER_HIDE_AFTER_PX && y > lastY + HEADER_SCROLL_DELTA_PX) {
      header.classList.add("header-hidden");
    } else if (y < lastY - HEADER_SCROLL_DELTA_PX || y <= HEADER_HIDE_AFTER_PX) {
      header.classList.remove("header-hidden");
    }
    lastY = y;
    ticking = false;
  }

  if (header) {
    updateHeader();
    window.addEventListener("scroll", () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    }, { passive: true });
  }

  // 4. Code block language badge + full-color Devicon SVG + Copy button
  const DEVICON_BASE = "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/";
  const LANG_META = {
    rust:         { name: "Rust",    url: "https://rustacean.net/assets/rustacean-flat-happy.svg" },
    go:           { name: "Go",      svg: "go/go-original.svg" },
    cpp:          { name: "C++",     svg: "cplusplus/cplusplus-original.svg" },
    c:            { name: "C",       svg: "c/c-original.svg" },
    python:       { name: "Python",  svg: "python/python-original.svg" },
    shellscript:  { name: "Shell",   svg: "bash/bash-original.svg", invertDark: true },
    shellsession: { name: "Shell",   svg: "bash/bash-original.svg", invertDark: true },
    bat:          { name: "Batch",   svg: "bash/bash-original.svg", invertDark: true },
    yaml:         { name: "YAML",    svg: "yaml/yaml-original.svg" },
    ini:          { name: "INI",     svg: "linux/linux-original.svg" },
    systemd:      { name: "systemd", svg: "linux/linux-original.svg" },
    json:         { name: "JSON",    svg: "json/json-original.svg" },
    ruby:         { name: "Ruby",    svg: "ruby/ruby-original.svg" },
    diff:         { name: "Diff",    svg: "git/git-original.svg" },
    java:         { name: "Java",    svg: "java/java-original.svg" },
    plain:        { name: "Text",    svg: "" },
  };

  document.querySelectorAll(".content pre.giallo").forEach((pre) => {
    const code = pre.querySelector("code");
    const lang = (code?.dataset.lang || "plain").toLowerCase();
    const info = LANG_META[lang] || { name: lang, svg: "" };

    const wrapper = document.createElement("div");
    wrapper.className = "code-block";
    pre.parentNode.insertBefore(wrapper, pre);

    const bar = document.createElement("div");
    bar.className = "code-bar";

    const label = document.createElement("span");
    label.className = "code-lang";
    const iconUrl = info.url || (info.svg ? DEVICON_BASE + info.svg : "");
    if (iconUrl) {
      const img = document.createElement("img");
      img.className = info.invertDark ? "code-lang-icon icon-invert-dark" : "code-lang-icon";
      img.src = iconUrl;
      img.alt = "";
      img.height = 16;
      img.loading = "lazy";
      label.appendChild(img);
    }
    const nameEl = document.createElement("span");
    nameEl.textContent = info.name;
    label.appendChild(nameEl);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "code-copy";
    copyBtn.textContent = "Copy";
    copyBtn.addEventListener("click", () => {
      const text = code ? code.innerText : pre.innerText;
      navigator.clipboard.writeText(text).then(() => {
        copyBtn.textContent = "Copied!";
        setTimeout(() => { copyBtn.textContent = "Copy"; }, COPY_FEEDBACK_MS);
      });
    });

    bar.append(label, copyBtn);
    wrapper.append(bar, pre);
  });

  // 5. Floating TOC scroll-spy
  const tocLinks = Array.from(document.querySelectorAll("#toc-list a[data-toc-id]"));
  if (tocLinks.length > 0 && "IntersectionObserver" in window) {
    const linkById = new Map();
    const headings = [];
    for (const link of tocLinks) {
      const id = link.dataset.tocId;
      const heading = document.getElementById(id);
      if (heading) {
        linkById.set(id, link);
        headings.push(heading);
      }
    }

    function setActive(id) {
      tocLinks.forEach((a) => a.classList.remove("active"));
      linkById.get(id)?.classList.add("active");
    }

    if (headings.length) setActive(headings[0].id);

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(entry.target.id);
      }
    }, { rootMargin: "-12% 0px -75% 0px", threshold: 0 });

    headings.forEach((h) => observer.observe(h));
  }

  // 6. Click-to-zoom image lightbox (delegated so it has no ordering dependency on step 4)
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCap = document.getElementById("lightbox-caption");
  const lbClose = document.getElementById("lightbox-close");
  const lbOpen = document.getElementById("lightbox-open");

  function openLightbox(src, alt, caption) {
    lbImg.src = src;
    lbImg.alt = alt || "";
    lbCap.textContent = caption || alt || "";
    if (lbOpen) lbOpen.href = src;
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
    lbImg.src = "";
  }

  if (lightbox) {
    const contentEl = document.querySelector(".content");
    if (contentEl) {
      contentEl.querySelectorAll("img").forEach((img) => {
        if (!img.classList.contains("code-lang-icon") && !img.closest("a")) {
          img.classList.add("zoomable");
        }
      });
      contentEl.addEventListener("click", (e) => {
        const img = e.target.closest("img.zoomable");
        if (!img) return;
        const fig = img.closest("figure");
        const cap = fig?.querySelector("figcaption")?.textContent || "";
        openLightbox(img.dataset.full || img.src, img.alt, cap);
      });
    }
    lbClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightbox.classList.contains("open")) closeLightbox();
    });
  }

  // 7. Interactive footnote popovers
  let popover = null;
  function closePopover() {
    if (popover) {
      popover.remove();
      popover = null;
    }
  }

  document.querySelectorAll(".footnote-reference a").forEach((refLink) => {
    refLink.addEventListener("click", (e) => {
      const href = refLink.getAttribute("href") || "";
      const hashIdx = href.indexOf("#");
      if (hashIdx === -1) return;
      const fnId = decodeURIComponent(href.slice(hashIdx + 1));
      const fnEl = document.getElementById(fnId);
      if (!fnEl) return;

      e.preventDefault();
      const wasSame = popover && popover.dataset.fnId === fnId;
      closePopover();
      if (wasSame) return;

      const clone = fnEl.cloneNode(true);
      clone.querySelectorAll('a[href*="#fr-"]').forEach((back) => back.remove());

      popover = document.createElement("div");
      popover.className = "fn-popover";
      popover.setAttribute("role", "tooltip");
      popover.dataset.fnId = fnId;

      const body = document.createElement("div");
      body.className = "fn-popover-body";
      body.innerHTML = clone.innerHTML;

      const foot = document.createElement("div");
      foot.className = "fn-popover-foot";

      const jump = document.createElement("a");
      jump.className = "fn-popover-jump";
      jump.href = `#${fnId}`;
      jump.textContent = "Jump to footnote ↓";
      jump.addEventListener("click", closePopover);

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "fn-popover-close";
      closeBtn.setAttribute("aria-label", "Close");
      closeBtn.textContent = "×";
      closeBtn.addEventListener("click", closePopover);

      foot.append(jump, closeBtn);
      popover.append(body, foot);
      document.body.appendChild(popover);

      const rect = refLink.getBoundingClientRect();
      const popRect = popover.getBoundingClientRect();
      const minLeft = window.scrollX + POPOVER_VIEWPORT_PAD_PX;
      const maxLeft = window.scrollX + document.documentElement.clientWidth - popRect.width - POPOVER_VIEWPORT_PAD_PX;
      const centeredLeft = rect.left + window.scrollX - popRect.width / 2 + rect.width / 2;
      const left = Math.max(minLeft, Math.min(centeredLeft, maxLeft));

      const flipMargin = POPOVER_GAP_PX * 2;
      let top = rect.bottom + window.scrollY + POPOVER_GAP_PX;
      if (rect.bottom + popRect.height + flipMargin > window.innerHeight && rect.top - popRect.height - flipMargin > 0) {
        top = rect.top + window.scrollY - popRect.height - POPOVER_GAP_PX;
      }

      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;
    });
  });

  document.addEventListener("click", (e) => {
    if (popover && !popover.contains(e.target) && !e.target.closest(".footnote-reference")) {
      closePopover();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePopover();
  });

  // 8. Pulsing highlight on footnote / anchor navigation (cleared only by real user input)
  let activeFlashEl = null;
  let flashTimer = null;

  function clearFlash() {
    if (activeFlashEl) {
      activeFlashEl.classList.remove("flash-highlight");
      activeFlashEl = null;
    }
    if (flashTimer) {
      clearTimeout(flashTimer);
      flashTimer = null;
    }
  }

  function flashTarget() {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return;
    clearFlash();
    activeFlashEl = el;
    // Force a layout reflow so re-adding the class restarts the CSS keyframe animation.
    void el.offsetWidth;
    el.classList.add("flash-highlight");
    flashTimer = setTimeout(clearFlash, FLASH_MAX_DURATION_MS);
  }

  ["wheel", "touchmove", "keydown"].forEach((evt) => {
    window.addEventListener(evt, () => {
      if (activeFlashEl) clearFlash();
    }, { passive: true });
  });
  window.addEventListener("hashchange", flashTarget);
  if (window.location.hash) setTimeout(flashTarget, INITIAL_HASH_DELAY_MS);
})();
