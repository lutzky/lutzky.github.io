# AGENTS.md

Guidelines for AI coding assistants working on this repository (`lutzky.net`).

## Authorship Boundary

- **Do not write or rewrite blog post prose.** All post content is written by the author (Ohad Lutzky).
- AI assistance is welcome for:
  - The bespoke Zola theme (`templates/`, `sass/`, `static/js/`)
  - Build/CI/devcontainer tooling (`.github/workflows/`, `.devcontainer/`, `zola.toml`)
  - Structural/technical edits to posts when asked (frontmatter metadata, `{{<figure ... />}}` markup, GFM alert syntax, `@/...` internal links, `{% raw %}` escaping, fixing broken links/formatting).

## Stack & Structure

- **Generator:** Zola (version pinned in `.zola-version`, currently `0.23.6`), with **no third-party theme submodule** — all templates and styles live directly in this repo.
- **Config:** Keep `zola.toml` small and readable.
- **Frontmatter:** Keep **YAML** (`---`) frontmatter on posts/pages (minimizes diff noise vs. TOML). Taxonomies use `tags` only (no `categories`).
- **Redirects & URLs:** Never break existing URLs or remove `aliases` (the `/YYYY/MM/DD/<slug>/` redirects). Keep standalone page `path`s intact (`/stuff/`, `/dov/`, `/linux-stuff/`, `/linux-stuff/ssh-public-key-authentication/`, `/russian-stress/`).
- **Subdirectory safety (PR previews):** PRs deploy to `https://lutzky.net/pr-preview/pr-<N>/`. Always use Zola's `get_url(...)` and `.permalink` in templates (and `data-base-url` in JS) instead of hardcoded `/...` paths.

## Content Conventions

- **Dates:** Always use ISO 8601 (`YYYY-MM-DD`) everywhere in the UI.
- **Admonitions:**
  - Open callouts use standard GitHub-Flavored Markdown alerts (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`). A standalone bold first line (`> **TL;DR**`) is promoted by CSS to replace the default label while keeping the alert's colorway and icon.
  - Collapsible callouts use `<details class="admonition note|tip|warning|example"><summary>...</summary>...</details>`.
- **Figures:** Use the Tera 2 component `{{<figure src="file.webp" caption="..." page={page} />}}` (defined in `templates/components/figure.html`). It auto-generates responsive `800w`/`1600w` WebP `srcset`s at build time while preserving full-resolution originals for the lightbox.
- **Literal template braces in code blocks:** Zola 0.23 processes `.md` files through Tera before Markdown; wrap code blocks containing literal `{{` or `{%` (e.g. Jinja2, Home Assistant YAML, Go templates) in `{% raw %}...{% endraw %}`.
- **Internal links:** Use Zola's build-checked `@/...` syntax so broken internal links fail `zola check`.
- **RTL posts:** Wrap Hebrew post bodies in `<div dir="rtl">...</div>`.

## Theme, CSS & JS Standards

- **Minimize JavaScript:** Prefer HTML and CSS over JS. Any JS added to `static/js/` must be justified (only for behavior HTML/CSS cannot express) and documented in the file's top header comment.
- **Idiomatic JS:** Use modern ES syntax (`const`/`let`, `Promise`, `Map`, DOM APIs), no frameworks or build steps, no magic numbers (use named constants), and lazy-load heavy assets (Disqus on click, `elasticlunr` + `search_index.en.js` only when Search is opened).
- **Clean Sass (`sass/style.scss`):**
  - Keep light/dark theming driven by CSS custom properties (`:root` / `[data-theme="dark"]`) and Zola's built-in Giallo themes (`catppuccin-latte` / `catppuccin-macchiato`).
  - Use shared Sass variables (`$bp-mobile`, `$bp-content`, `$bp-toc`, `--header-height`, `$alerts` map) instead of magic numbers or duplicated rules.
  - Avoid `!important` and prune dead/unused classes when iterating.
  - Monospace font is **Iosevka** (`400`, `400-italic`, `500`, `700` via Fontsource); code block language icons use full-color Devicon SVGs (with Ferris for Rust and Gopher for Go).
- **Clean `static/`:**
  - Keep `static/icon.png` as the single canonical icon (all PNG favicons and `apple-touch-icon` are generated from it via `resize_image`).
  - Co-locate post-specific images/files inside the post's bundle directory (`content/posts/<slug>/`) rather than putting them in `static/`.
  - Never commit `public/` or `static/processed_images/` (both are gitignored).

## Verification

Before committing changes:

```bash
zola check --skip-external-links
zola build
```

For local LAN preview without hardcoded hostnames, build with `zola build --base-url /` and serve `public/`.
