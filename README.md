# Shallow and Pedantic (`lutzky.net`)

Authoring guide for this [Zola](https://www.getzola.org/) blog (pinned in
`.zola-version`). For AI assistant guidelines, see [AGENTS.md](AGENTS.md).

## Local Preview & Checks

```bash
zola serve                      # Live reload at http://127.0.0.1:1111
zola build --base-url /         # Build with root-relative links for LAN preview
zola check --skip-external-links
```

## Starting a New Post

Create `content/posts/<slug>/index.md` (for posts with images/assets) or
`content/posts/<slug>.md` (text-only) with YAML frontmatter:

```yaml
---
title: "Post Title"
date: 2026-12-28
slug: my-post-slug
description: "1–2 sentence summary (used on homepage cards and social embeds)."
taxonomies:
  tags: ["software"]
extra:
  subtitle: "Optional subtitle shown under the title"
  featured_image: "hero.webp" # Optional; co-located image, enables full-bleed hero
---
```

- **Always set `slug:` explicitly** so URLs stay stable if a file is renamed.
  (Zola otherwise derives the slug from the filename/directory; see
  [Zola Page Front Matter](https://www.getzola.org/documentation/content/page/#front-matter).)
- **Prefer `description:` over `<!-- more -->`:** `description` powers homepage
  summaries, `<meta name="description">`, and Open Graph / Twitter cards. Older
  posts without `description` still fall back to `<!-- more -->` (`page.summary`).
- **Preserve old URLs** with `aliases: ["/old/path/"]` if you ever move a post.
- **Drafts:** add `draft: true` (excluded from production, included in PR
  previews).

## Figures (Auto-Resized + Lightbox)

Use the `figure` Tera 2 component (`templates/components/figure.html`):

```markdown
{{<figure
  src="photo.webp"
  caption="Caption with [Markdown links](https://example.com)"
  page={page}
/>}}
```

- Generates responsive `800w`/`1600w` WebP `srcset`s, sets `width`/`height` to
  prevent layout shift, and opens the full-resolution original in the lightbox.
- `page={page}` is required because Tera 2 components run in isolated scope and
  need `page.colocated_path` to locate co-located images.
- Wrap attributes across lines if the call exceeds 80 characters (for `MD013`).

## Admonitions

### Open Admonitions (GitHub-Flavored Alerts)

Enabled via `github_alerts = true` in `zola.toml` (see
[GitHub Alerts syntax](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts)).
Available types: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`.

```markdown
> [!TIP]
> **TL;DR**
>
> Use a standalone bold first line (`> **Title**`) to replace the default
> "Tip"/"Note" label while keeping the alert's colorway and icon.
```

### Collapsible Admonitions

Use standard `<details>` with `class="admonition <type>"` where `<type>` is
`note`, `tip`, `warning`, or `example`. Collapsed by default; add the `open`
attribute (`<details class="admonition example" open>`) to start expanded:

```markdown
<details class="admonition example">
<summary>Full YAML config</summary>

Markdown content here (keep blank lines inside `<details>`).

</details>
```

## Code Blocks, Line Numbers & Escaping `{{` / `{%`

- **Highlighting & line numbers:** Zola uses Giallo (`catppuccin-latte` /
  `catppuccin-macchiato`). Enable line numbers or highlight specific lines with
  comma-separated fence annotations like ```` ```rust,linenos,hl_lines=3 5-7 ````
  — see [Zola Syntax Highlighting](https://www.getzola.org/documentation/content/syntax-highlighting/).
- **Literal `{{` or `{%` in code blocks:** Zola 0.23 processes `.md` files
  through Tera before Markdown. Wrap code blocks containing Jinja2, Home
  Assistant YAML, or Go templates in `{% raw %}...{% endraw %}` (with blank
  lines around the code fence for `MD031`) — see
  [Tera docs](https://keats.github.io/tera/).

## Links & Co-Located Assets

- **Internal posts/pages:** Use Zola's build-checked `@/...` syntax, e.g.
  `[previous post](@/posts/rust.md)` — see
  [Zola Internal Links](https://www.getzola.org/documentation/content/linking/#internal-links).
- **Co-located files** (PDFs, MP3s, etc.): Use plain relative Markdown links
  like `[paper](sybils.pdf)`. Zola resolves them to full URLs automatically, and
  CI validates every local link/asset offline via `lychee`.

## RTL (Hebrew) Posts

Wrap the Hebrew body in `<div dir="rtl">` with a local `MD033` disable:

```markdown
<!-- markdownlint-disable-next-line MD033 -->
<div dir="rtl">

...

</div>
```

## Linters (`markdownlint` & `cspell`)

- **Markdownlint:** Config is in `.markdownlint.yaml` (`MD013` 80-char lines;
  `MD033` allows `figure`, `details`, `summary`). Runs in CI on `content/**/*.md`.
  Override locally with `<!-- markdownlint-disable-next-line MD013 -->` — see
  [markdownlint rules](https://github.com/DavidAnson/markdownlint/blob/main/doc/Rules.md).
- **CSpell:** Config is in `cspell.json` with shared vocabulary in
  `project-words.txt`. Override per-file with `<!-- cSpell: word foo bar -->`
  — see [CSpell document settings](https://cspell.org/configuration/document-settings/).

## Hugo-isms to Avoid

<!-- markdownlint-disable MD013 -->
| Hugo / LoveIt habit | Zola equivalent |
| :--- | :--- |
| `{{< admonition ... >}}` | `> [!NOTE]` or `<details class="admonition ...">` |
| `{{< image src="..." >}}` | `{{<figure src="..." caption="..." page={page} />}}` |
| `{{< ref "posts/foo" >}}` | `@/posts/foo.md` (or `@/posts/foo/index.md`) |
| `{{< link "a.pdf" "Title" >}}` | `[Title](a.pdf)` |
| `summary:` in frontmatter | `description:` |
| Top-level `tags:` | Nested under `taxonomies:` → `tags:` |
| `categories:` | Use `tags:` only |
| `resources:` / `featuredImagePreview:` | `extra:` → `featured_image:` |
| ```` ```yaml {linenos=false} ```` | ```` ```yaml ```` (or ```` ```yaml,linenos ```` to enable) |
| `<!--more-->` (no spaces) | Prefer `description:` (or `<!-- more -->` with spaces) |
<!-- markdownlint-enable MD013 -->

<!-- cSpell: word linenos -->
