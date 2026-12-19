import assert from "node:assert/strict";
import test from "node:test";
import { parseDirectives } from "../src/parser.ts";
import { indexNote } from "../src/reading.ts";

const ranges = (source: string) =>
  parseDirectives(source).map((directive) => ({
    kind: directive.kind,
    country: directive.country,
    content: source.slice(directive.content.from, directive.content.to),
  }));

test("parses complete country directives and leaves other source unmatched", () => {
  assert.deepEqual(ranges("my[one **two**] and ph[three]"), [
    { kind: "inline", country: "my", content: "one **two**" },
    { kind: "inline", country: "ph", content: "three" },
  ]);

  assert.deepEqual(ranges(":::my\nfirst\n\nsecond *paragraph*\n:::\n"), [
    {
      kind: "block",
      country: "my",
      content: "first\n\nsecond *paragraph*\n",
    },
  ]);

  assert.deepEqual(ranges("my[]\n\n:::ph\n:::\n"), [
    { kind: "inline", country: "my", content: "" },
    { kind: "block", country: "ph", content: "" },
  ]);

  assert.deepEqual(ranges("Army[x] paragraph[x] my[yes] ph[yes]"), [
    { kind: "inline", country: "my", content: "yes" },
    { kind: "inline", country: "ph", content: "yes" },
  ]);

  assert.deepEqual(ranges("my[outer [inner] text]"), [
    { kind: "inline", country: "my", content: "outer [inner] text" },
  ]);

  assert.deepEqual(
    ranges(
      "Normal, then my[Malaysian], more normal, then ph[Philippine], end.",
    ),
    [
      { kind: "inline", country: "my", content: "Malaysian" },
      { kind: "inline", country: "ph", content: "Philippine" },
    ],
  );

  assert.deepEqual(ranges("my[incomplete\n\n:::ph\nnot closed\n"), []);
  assert.deepEqual(
    ranges("Plain **Markdown** with [a link](https://example.com)."),
    [],
  );
});

test("recovers a complete inline directive within unfinished markup", () => {
  assert.deepEqual(ranges("my[unfinished ph[complete]\r\nmy[next]"), [
    { kind: "inline", country: "ph", content: "complete" },
    { kind: "inline", country: "my", content: "next" },
  ]);
  assert.deepEqual(ranges("my[outer ph[inner]]"), [
    { kind: "inline", country: "my", content: "outer ph[inner]" },
  ]);
});

test("indexes CRLF line starts and the first block opener before a closing marker", () => {
  const source = ":::my\r\n:::ph\r\nmy[inside]\r\n:::\r\nph[outside]";
  assert.deepEqual(ranges(source), [
    { kind: "block", country: "my", content: ":::ph\r\nmy[inside]\r\n" },
    { kind: "inline", country: "my", content: "inside" },
    { kind: "inline", country: "ph", content: "outside" },
  ]);

  const note = indexNote(source);
  assert.deepEqual(note.lineStarts, [0, 7, 14, 26, 31]);
  assert.deepEqual(
    note.inline.map(({ open }) => open.from),
    [14, 31],
  );
  assert.deepEqual(
    note.blocks.map(({ close }) => close.from),
    [26],
  );
});
