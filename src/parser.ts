export type Country = "my" | "ph";

export interface SourceRange {
  from: number;
  to: number;
}

export interface Directive {
  kind: "inline" | "block";
  country: Country;
  open: SourceRange;
  content: SourceRange;
  close: SourceRange;
}

export function inlineDirectiveEnd(
  source: string,
  from: number,
  country: Country,
): number | undefined {
  if (
    !source.startsWith(`${country}[`, from) ||
    (from > 0 && /\w/.test(source[from - 1] ?? ""))
  ) {
    return undefined;
  }

  // Brackets nest. Backslashes do not escape brackets.
  let depth = 1;
  for (let cursor = from + 3; cursor < source.length; cursor += 1) {
    const character = source[cursor];
    if (character === "\n" || character === "\r") break;
    if (character === "[") depth += 1;
    if (character === "]" && --depth === 0) return cursor + 1;
  }
  return undefined;
}

function parseInline(source: string): Directive[] {
  const directives: Directive[] = [];

  for (let from = 0; from < source.length; from += 1) {
    const country = source.startsWith("my[", from)
      ? "my"
      : source.startsWith("ph[", from)
        ? "ph"
        : undefined;
    if (!country) continue;

    const to = inlineDirectiveEnd(source, from, country);
    if (to === undefined) continue;

    directives.push({
      kind: "inline",
      country,
      open: { from, to: from + 3 },
      content: { from: from + 3, to: to - 1 },
      close: { from: to - 1, to },
    });
    from = to - 1;
  }

  return directives;
}

function parseBlocks(source: string): Directive[] {
  const lines = [...source.matchAll(/^.*(?:\r?\n|$)/gm)].filter(
    (match) => match[0] !== "",
  );
  const directives: Directive[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line?.index === undefined) continue;
    const opening = line[0].match(/^:::(my|ph)[ \t]*(?:\r?\n|$)$/);
    if (!opening) continue;

    for (
      let closeIndex = index + 1;
      closeIndex < lines.length;
      closeIndex += 1
    ) {
      const closing = lines[closeIndex];
      if (closing?.index === undefined) continue;
      if (!/^:::[ \t]*(?:\r?\n|$)$/.test(closing[0])) continue;

      const openLineEnd = line.index + line[0].replace(/\r?\n$/, "").length;
      const contentFrom = line.index + line[0].length;
      const closeLineEnd =
        closing.index + closing[0].replace(/\r?\n$/, "").length;
      directives.push({
        kind: "block",
        country: opening[1] as Country,
        open: { from: line.index, to: openLineEnd },
        content: { from: contentFrom, to: closing.index },
        close: { from: closing.index, to: closeLineEnd },
      });
      index = closeIndex;
      break;
    }
  }

  return directives;
}

export function parseDirectives(source: string): Directive[] {
  return [...parseInline(source), ...parseBlocks(source)].sort(
    (left, right) => left.open.from - right.open.from,
  );
}
