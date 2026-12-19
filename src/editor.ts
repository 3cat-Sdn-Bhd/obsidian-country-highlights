import { editorLivePreviewField } from "obsidian";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { parseDirectives } from "./parser";

function buildDecorations(view: EditorView) {
  if (!view.state.field(editorLivePreviewField, false)) return Decoration.none;

  const source = view.state.doc.toString();
  const ranges = parseDirectives(source)
    .filter(({ content }) => content.from < content.to)
    .map(({ country, content }) =>
      Decoration.mark({ class: `country-directive-${country}` }).range(
        content.from,
        content.to,
      ),
    );
  return Decoration.set(ranges, true);
}

export const countryEditorPlugin = ViewPlugin.fromClass(
  class {
    decorations;

    constructor(view: EditorView) {
      this.decorations = buildDecorations(view);
    }

    update(update: ViewUpdate) {
      const livePreviewChanged =
        update.startState.field(editorLivePreviewField, false) !==
        update.state.field(editorLivePreviewField, false);
      if (update.docChanged || livePreviewChanged) {
        this.decorations = buildDecorations(update.view);
      }
    }
  },
  { decorations: (plugin) => plugin.decorations },
);
