import { Plugin, TFile, type TAbstractFile } from "obsidian";
import { countryEditorPlugin } from "./editor";
import { parseDirectives } from "./parser";
import {
  indexNote,
  renderInlineDirectives,
  renderNoteSection,
} from "./reading";

const maxCachedNotes = 8;

export default class CountryDirectivesPlugin extends Plugin {
  onload() {
    const { vault } = this.app;
    const notes = new Map<
      TFile,
      Promise<ReturnType<typeof indexNote> | undefined>
    >();
    const versions = new WeakMap<TFile, object>();
    const invalidate = (file: TAbstractFile) => {
      if (!(file instanceof TFile)) return;
      notes.delete(file);
      versions.delete(file);
    };
    this.registerEvent(vault.on("modify", invalidate));
    this.registerEvent(vault.on("delete", invalidate));
    this.registerEvent(vault.on("rename", invalidate));

    this.registerEditorExtension(countryEditorPlugin);
    this.registerMarkdownPostProcessor(async (element, context) => {
      const section = context.getSectionInfo(element);
      if (!section) {
        // Live Preview table cells have no section info; the cell text is the whole source.
        renderInlineDirectives(
          element,
          parseDirectives(element.textContent ?? ""),
        );
        return;
      }
      const file = vault.getAbstractFileByPath(context.sourcePath);
      if (!(file instanceof TFile)) return;

      // Share one index across section renders. A version token also tracks
      // in-flight reads after an entry falls out of the bounded cache.
      const version = versions.get(file) ?? {};
      versions.set(file, version);
      const note =
        notes.get(file) ??
        vault.cachedRead(file).then((source) => {
          return versions.get(file) === version ? indexNote(source) : undefined;
        });
      notes.delete(file);
      notes.set(file, note);
      if (notes.size > maxCachedNotes) {
        const oldest = notes.keys().next().value;
        if (oldest) notes.delete(oldest);
      }

      let indexed: Awaited<typeof note>;
      try {
        indexed = await note;
      } catch (error) {
        if (notes.get(file) === note) notes.delete(file);
        throw error;
      }
      if (!indexed || versions.get(file) !== version) return;
      renderNoteSection(element, indexed, section.lineStart, section.lineEnd);
    });
  }
}
