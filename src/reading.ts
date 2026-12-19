import { inlineDirectiveEnd, type Directive } from "./parser";

interface TextPosition {
  node: Text;
  offset: number;
}

function textPosition(root: Node, offset: number): TextPosition | undefined {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let consumed = 0;
  for (
    let node = walker.nextNode() as Text | null;
    node;
    node = walker.nextNode() as Text | null
  ) {
    if (consumed + node.data.length >= offset) {
      return { node, offset: offset - consumed };
    }
    consumed += node.data.length;
  }
  return undefined;
}

function renderedInlineRanges(root: HTMLElement, directives: Directive[]) {
  const text = root.textContent ?? "";
  const ranges: Array<{
    from: number;
    to: number;
    country: Directive["country"];
  }> = [];
  let cursor = 0;

  for (const directive of directives) {
    let from = text.indexOf(`${directive.country}[`, cursor);
    let to: number | undefined;
    while (from >= 0) {
      to = inlineDirectiveEnd(text, from, directive.country);
      if (to !== undefined) break;
      from = text.indexOf(`${directive.country}[`, from + 1);
    }
    if (from < 0 || to === undefined) break;
    ranges.push({ from, to, country: directive.country });
    cursor = to;
  }

  return ranges;
}

function removeEdgeText(
  fragment: DocumentFragment,
  fromStart: number,
  fromEnd: number,
) {
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (
    let node = walker.nextNode() as Text | null;
    node;
    node = walker.nextNode() as Text | null
  ) {
    nodes.push(node);
  }

  let remaining = fromStart;
  for (const node of nodes) {
    const count = Math.min(remaining, node.data.length);
    node.deleteData(0, count);
    remaining -= count;
    if (remaining === 0) break;
  }

  remaining = fromEnd;
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index];
    if (!node) continue;
    const count = Math.min(remaining, node.data.length);
    node.deleteData(node.data.length - count, count);
    remaining -= count;
    if (remaining === 0) break;
  }
}

export function renderInlineDirectives(
  root: HTMLElement,
  directives: Directive[],
) {
  const ranges = renderedInlineRanges(
    root,
    directives.filter((directive) => directive.kind === "inline"),
  );

  for (let index = ranges.length - 1; index >= 0; index -= 1) {
    const rendered = ranges[index];
    if (!rendered) continue;
    const start = textPosition(root, rendered.from);
    const end = textPosition(root, rendered.to);
    if (!start || !end) continue;

    const range = document.createRange();
    range.setStart(start.node, start.offset);
    range.setEnd(end.node, end.offset);
    const content = range.extractContents();
    removeEdgeText(content, 3, 1);
    const wrapper = document.createElement("span");
    wrapper.className = `country-directive-${rendered.country}`;
    wrapper.append(content);
    range.insertNode(wrapper);
  }
}

export function renderBlockSection(
  root: HTMLElement,
  directives: Directive[],
  sectionFrom: number,
  sectionTo: number,
) {
  const block = directives.find(
    (directive) =>
      directive.kind === "block" &&
      directive.content.from < sectionTo &&
      directive.content.to > sectionFrom,
  );
  if (block) root.classList.add(`country-directive-${block.country}`);

  const marker = directives.some(
    (directive) =>
      directive.kind === "block" &&
      ((directive.open.from >= sectionFrom && directive.open.to <= sectionTo) ||
        (directive.close.from >= sectionFrom &&
          directive.close.to <= sectionTo)),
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
