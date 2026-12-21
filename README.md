# Country Highlights

An Obsidian plugin that colors Malaysian and Philippine content in your notes.

## Install

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/3cat-Sdn-Bhd/obsidian-country-highlights/releases/latest).
2. Put them in `<your vault>/.obsidian/plugins/country-highlights/`.
3. Restart Obsidian.
4. Enable **Country Highlights** under **Settings → Community plugins**.

On iOS, the plugin bundle requires iOS 14 or later.

## Use

Inline (must close on the same line):

```markdown
my[Malaysian content] and ph[Philippine content]
```

Block (markers on their own lines):

```markdown
:::my

Malaysian content across paragraphs.

:::
```

MY content renders in rose, PH content in blue, in both Reading mode and Live Preview. Reading mode hides the markers. Incomplete directives and unmarked Markdown stay unchanged.

## Custom colors

Add a CSS snippet to your vault:

```css
.theme-light {
  --country-directive-my: #b42318;
  --country-directive-ph: #175cd3;
}
```

## Development

Use [Bun 1.5.x](https://bun.com/docs/installation) to install dependencies and run the checks.

```sh
bun install --frozen-lockfile
bun run lint
bun run format --check
bun test
bun run build
bun audit
```

`bun run build` writes the plugin bundle to `dist/main.js`. Run `bun run dev` to rebuild it on changes and `bun run format` to apply formatting.
