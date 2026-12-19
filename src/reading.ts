import { scanInlineDirectives, type Directive, type indexNote } from "./parser";

interface TextPosition {
  node: Text;
  offset: number;
}

function textPositions(root: Node) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode() as Text | null;
  let consumed = 0;

  return (offset: number): TextPosition | undefined => {
    while (node && consumed + node.length < offset) {
      consumed += node.length;
      node = walker.nextNode() as Text | null;
    }
    return node ? { node, offset: offset - consumed } : undefined;
  };
}

function renderedInlineRanges(root: HTMLElement, directives?: Directive[]) {
  const ranges: Array<{
    start: TextPosition;
    end: TextPosition;
    country: Directive["country"];
  }> = [];
  if (directives?.length === 0) return ranges;

  const position = textPositions(root);
  let next = 0;
  for (const { from, to, country } of scanInlineDirectives(
    root.textContent ?? "",
  )) {
    const directive = directives?.[ranges.length];
    if (directives && !directive) break;
    if (from < next || (directive && country !== directive.country)) continue;

    const start = position(from);
    const end = position(to);
    if (!start || !end) break;
    ranges.push({ start, end, country });
    next = to;
  }

  return ranges;
}

function removeInlineMarkers(fragment: DocumentFragment) {
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
  for (
    let node = walker.lastChild() as Text | null;
    node;
    node = walker.previousNode() as Text | null
  ) {
    if (node.length === 0) continue;
    node.deleteData(node.length - 1, 1);
    break;
  }

  walker.currentNode = fragment;
  let remaining = 3;
  for (
    let node = walker.nextNode() as Text | null;
    node && remaining > 0;
    node = walker.nextNode() as Text | null
  ) {
    const count = Math.min(remaining, node.length);
    node.deleteData(0, count);
    remaining -= count;
  }
}

export function renderInlineDirectives(
  root: HTMLElement,
  directives?: Directive[],
) {
  const ranges = renderedInlineRanges(root, directives);

  for (let index = ranges.length - 1; index >= 0; index -= 1) {
    const rendered = ranges[index];
    if (!rendered) continue;
    const { start, end, country } = rendered;

    const range = document.createRange();
    range.setStart(start.node, start.offset);
    range.setEnd(end.node, end.offset);
    const content = range.extractContents();
    removeInlineMarkers(content);
    const wrapper = document.createElement("span");
    wrapper.className = `country-directive-${country}`;
    wrapper.append(content);
    range.insertNode(wrapper);
  }
}

function renderBlockSection(
  root: HTMLElement,
  directives: Directive[],
  sectionFrom: number,
  sectionTo: number,
) {
  const block = directives.find(
    (directive) =>
      directive.content.from < sectionTo && directive.content.to > sectionFrom,
  );
  if (block) root.classList.add(`country-directive-${block.country}`);

  const marker = directives.some(
    (directive) =>
      (directive.open.from >= sectionFrom && directive.open.to <= sectionTo) ||
      (directive.close.from >= sectionFrom && directive.close.to <= sectionTo),
  );
  if (!marker) return;

  for (const element of [
    root,
    ...Array.from(root.querySelectorAll<HTMLElement>("p")),
  ]) {
    if (/^:::(?:my|ph)?$/.test(element.textContent?.trim() ?? "")) {
      element.remove();
    }
  }
}

function overlappingDirectives(
  directives: Directive[],
  from: number,
  to: number,
) {
  // Within either kind, directives are ordered and never overlap each other.
  let start = 0;
  let end = directives.length;
  while (start < end) {
    const middle = start + Math.floor((end - start) / 2);
    const directive = directives[middle];
    if (directive && directive.close.to <= from) start = middle + 1;
    else end = middle;
  }

  const overlapping: Directive[] = [];
  for (let index = start; index < directives.length; index += 1) {
    const directive = directives[index];
    if (!directive || directive.open.from >= to) break;
    overlapping.push(directive);
  }
  return overlapping;
}

export function renderNoteSection(
  root: HTMLElement,
  note: ReturnType<typeof indexNote>,
  lineStart: number,
  lineEnd: number,
) {
  const from = note.lineStarts[lineStart] ?? note.length;
  const to = note.lineStarts[lineEnd + 1] ?? note.length;
  const inline = overlappingDirectives(note.inline, from, to).filter(
    (directive) => directive.open.from >= from && directive.close.to <= to,
  );
  renderInlineDirectives(root, inline);
  renderBlockSection(
    root,
    overlappingDirectives(note.blocks, from, to),
    from,
    to,
  );
}
