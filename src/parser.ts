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

  for (const { 0: line, index: from } of source.matchAll(/^.*(?:\r?\n|$)/gm)) {
    if (opening) {
      if (!/^:::[ \t]*(?:\r?\n|$)$/.test(line)) continue;
      directives.push({
        kind: "block",
        country: opening.country,
        open: opening.open,
        content: { from: opening.contentFrom, to: from },
        close: { from, to: from + line.replace(/\r?\n$/, "").length },
      });
      opening = undefined;
      continue;
    }

    const country = line.match(/^:::(my|ph)[ \t]*(?:\r?\n|$)$/)?.[1];
    if (country !== "my" && country !== "ph") continue;
    opening = {
      country,
      open: { from, to: from + line.replace(/\r?\n$/, "").length },
      contentFrom: from + line.length,
    };
  }

  return directives;
}

export function parseDirectives(source: string): Directive[] {
  return [...parseInline(source), ...parseBlocks(source)].sort(
    (left, right) => left.open.from - right.open.from,
  );
}
