# Country Highlights

An Obsidian plugin that colors Malaysian and Philippine content in your notes.

## Install

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/turisanapo/obsidian-country-highlights/releases/latest).
2. Put them in `<your vault>/.obsidian/plugins/country-highlights/`.
3. Restart Obsidian.
4. Enable **Country Highlights** under **Settings → Community plugins**.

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

```sh
npm install
npm run build
npm test
```
