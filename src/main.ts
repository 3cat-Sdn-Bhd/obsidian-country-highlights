import { Plugin, TFile } from "obsidian";
import { countryEditorPlugin } from "./editor";
import { parseDirectives } from "./parser";
import { renderBlockSection, renderInlineDirectives } from "./reading";

function lineOffset(source: string, line: number) {
  let offset = 0;
  for (let current = 0; current < line; current += 1) {
    const next = source.indexOf("\n", offset);
    if (next < 0) return source.length;
    offset = next + 1;
  }
  return offset;
}

export default class CountryDirectivesPlugin extends Plugin {
  onload() {
    this.registerEditorExtension(countryEditorPlugin);
    this.registerMarkdownPostProcessor(async (element, context) => {
      const section = context.getSectionInfo(element);
      const file = this.app.vault.getAbstractFileByPath(context.sourcePath);
      if (!section || !(file instanceof TFile)) return;

      const source = await this.app.vault.cachedRead(file);
      const directives = parseDirectives(source);
      if (directives.length === 0) return;

      const sectionFrom = lineOffset(source, section.lineStart);
      const sectionTo = lineOffset(source, section.lineEnd + 1);
      const inline = directives.filter(
        (directive) =>
          directive.kind === "inline" &&
          directive.open.from >= sectionFrom &&
          directive.close.to <= sectionTo,
      );
      renderInlineDirectives(element, inline);
      renderBlockSection(element, directives, sectionFrom, sectionTo);
    });
  }
}
