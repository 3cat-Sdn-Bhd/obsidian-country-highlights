import assert from "node:assert/strict";
import test from "node:test";
import { parseDirectives } from "../src/parser.ts";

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
