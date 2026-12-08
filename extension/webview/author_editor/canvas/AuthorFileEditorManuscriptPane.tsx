import type * as React from "react";
import * as PaneOfCellKind from "./pane_of_cell_kind";

interface AuthorFileEditorManuscriptPaneProps {
    children: React.ReactNode;
}

export function AuthorFileEditorManuscriptPane({
    children,
}: AuthorFileEditorManuscriptPaneProps) {
    return (
        <section
            className="author-file-editor-pane author-file-editor-manuscript-pane"
            aria-label={PaneOfCellKind.MANUSCRIPT_PANE}
        >
            <h2 className="author-file-editor-pane-title">
                {PaneOfCellKind.MANUSCRIPT_PANE}
            </h2>
            {children}
        </section>
    );
}
