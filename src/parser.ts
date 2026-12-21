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

export function scanInlineDirectives(source: string) {
  const matches: Array<SourceRange & { country: Country }> = [];
  const closingBrackets: number[] = [];

  // Match brackets right to left so each bracket is visited once, even when
  // an outer directive is incomplete and an inner directive is complete.
  for (let index = source.length - 1; index >= 0; index -= 1) {
    const character = source[index];
    if (character === "\n" || character === "\r") closingBrackets.length = 0;
    if (character === "]") closingBrackets.push(index);
    if (character !== "[") continue;

    const close = closingBrackets.pop();
    const from = index - 2;
    if (close === undefined || from < 0) continue;
    const country = source.slice(from, index);
    if (country !== "my" && country !== "ph") continue;
    if (from > 0 && /\w/.test(source[from - 1] ?? "")) continue;
    matches.push({ from, to: close + 1, country });
  }

  return matches.reverse();
}

function parseInline(source: string): Directive[] {
  const directives: Directive[] = [];
  let next = 0;

  for (const { from, to, country } of scanInlineDirectives(source)) {
    if (from < next) continue;
    directives.push({
      kind: "inline",
      country,
      open: { from, to: from + 3 },
      content: { from: from + 3, to: to - 1 },
      close: { from: to - 1, to },
    });
    next = to;
  }

  return directives;
}

function parseBlocks(source: string): Directive[] {
  const directives: Directive[] = [];
  let opening:
    { country: Country; open: SourceRange; contentFrom: number } | undefined;

  for (const { 0: marker, 1: country, index: from } of source.matchAll(
    /^:::(my|ph)?[ \t]*(?:\r?\n|$)/gm,
  )) {
    const range = { from, to: from + marker.replace(/\r?\n$/, "").length };
    if (country === "my" || country === "ph") {
      opening ??= { country, open: range, contentFrom: from + marker.length };
    } else if (opening) {
      directives.push({
        kind: "block",
        country: opening.country,
        open: opening.open,
        content: { from: opening.contentFrom, to: from },
        close: range,
      });
      opening = undefined;
    }
  }

  return directives;
}

export function parseDirectives(source: string): Directive[] {
  return [...parseInline(source), ...parseBlocks(source)].sort(
    (left, right) => left.open.from - right.open.from,
  );
}

export function indexNote(source: string) {
  const lineStarts = [0];
  for (
    let newline = source.indexOf("\n");
    newline >= 0;
    newline = source.indexOf("\n", newline + 1)
  ) {
    lineStarts.push(newline + 1);
  }

  return {
    length: source.length,
    lineStarts,
    inline: parseInline(source),
    blocks: parseBlocks(source),
  };
}
