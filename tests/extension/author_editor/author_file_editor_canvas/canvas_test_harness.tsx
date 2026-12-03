import * as React from "react";
import * as ReactDom from "react-dom";
import * as ReactDomClient from "react-dom/client";
import * as AuthorFileEditorCanvas from "../../../../extension/webview/author_editor/author_file_editor_canvas/AuthorFileEditorCanvas";
import * as AuthorFileEditorSelectionFence from "../../../../extension/webview/author_editor/AuthorFileEditorSelectionFence";
import * as WebviewRenderState from "../../../../extension/vscode_runtime/webview_commands/webview_render_state";
import type * as StoryGeneration from "../../../../extension/vscode_runtime/story_generation/story_generation";
import type * as AuthorDocumentCellTypes from "../../../../extension/vscode_runtime/runtime_commands/author_document_cell_types";
import type * as AuthorFileEditorCommandCards from "../../../../extension/webview/author_editor/author_file_editor_command_cards";
import type * as Cell from "authordoc/storydoc/cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as Parser from "authordoc/storydoc/parser";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

interface Invocation {
    type: string;
    commandName: string;
    commandArguments: Record<string, unknown>;
}

export const posted: Invocation[] = [];

export function markdownCell(
    source: string,
    id = source,
): MarkdownCell.MarkdownCell {
    return new MarkdownCell.MarkdownCell(source, false, id);
}

export type CellDrawings = Partial<
    Record<string, (cell: Cell.Cell) => React.ReactNode>
>;

function SelectsTheStoryAnnotations({
    storyAnnotationsSelected,
}: {
    storyAnnotationsSelected: Record<
        string,
        AuthorFileEditorSelectionFence.StoryAnnotationSelected
    >;
}) {
    const selection =
        AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    return ReactDom.createPortal(
        <button
            className="test-select-the-story-annotations"
            data-selection={JSON.stringify({
                storyAnnotationsSelected: selection.storyAnnotationsSelected,
                storyTextSelected: selection.storyTextSelected,
            })}
            onClick={() => {
                for (const [cellKind, selected] of Object.entries(
                    storyAnnotationsSelected,
                )) {
                    selection.selectTheStoryAnnotation(
                        cellKind,
                        selected.annotationCellId,
                    );
                    selection.selectThePassage(cellKind, selected.passageId);
                }
            }}
        />,
        document.body,
    );
}

export function selectionShown(): unknown {
    return JSON.parse(
        (
            document.querySelector(
                ".test-select-the-story-annotations",
            ) as HTMLElement
        ).dataset.selection!,
    );
}

class CellsDrawnAs implements AuthorFileEditorCanvas.CellRenderer {
    constructor(
        private readonly drawings: CellDrawings,
        private readonly storyAnnotationsSelected: Record<
            string,
            AuthorFileEditorSelectionFence.StoryAnnotationSelected
        >,
    ) {}

    render(cell: Cell.Cell): React.ReactNode {
        const cellAsWritten = cell.serialize();
        const cellKind = Parser.deserializeKind(cellAsWritten);
        const drawing = this.drawings[cellKind];
        if (!drawing) {
            return null;
        }
        return (
            <>
                {drawing(cell)}
                <SelectsTheStoryAnnotations
                    storyAnnotationsSelected={this.storyAnnotationsSelected}
                />
            </>
        );
    }
}

const CELL_DRAWINGS: CellDrawings = {
    markdown: (cell) => {
        const cellAsWritten = cell.serialize();
        const cellText = Parser.deserializeSource(cellAsWritten);
        return <div className="test-cell">{cellText}</div>;
    },
};

export function command(
    commandName: string,
    buttonGroup: string,
): AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard {
    return {
        commandName,
        buttonGroup,
        iconClassName: `codicon codicon-${commandName.toLowerCase()}`,
        tooltip: commandName,
    };
}

export const INSERT_COMMAND = command("insertCell", "insert");

export function cellType(
    cellKind: string,
    insertMenuGroup: string,
): AuthorDocumentCellTypes.AuthorDocumentCellType {
    return {
        cellKind,
        menuLabel: cellKind,
        insertMenuGroup,
    };
}

export async function mountCanvas(options: {
    cells?: Cell.Cell[];
    commands?: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[];
    cellTypes?: AuthorDocumentCellTypes.AuthorDocumentCellType[];
    cellDrawings?: CellDrawings;
    storyAnnotationsSelected?: Record<
        string,
        AuthorFileEditorSelectionFence.StoryAnnotationSelected
    >;
    storyGeneration?: StoryGeneration.StoryGeneration | null;
}): Promise<void> {
    posted.length = 0;
    document.body.innerHTML = "";
    const container = document.createElement("div");
    document.body.append(container);
    const renderState = new WebviewRenderState.WebviewRenderState().with({
        cells: options.cells ?? [],
        commands: options.commands ?? [INSERT_COMMAND],
        storyGeneration: options.storyGeneration ?? null,
    });
    await React.act(async () => {
        ReactDomClient.createRoot(container).render(
            <AuthorFileEditorCanvas.AuthorFileEditorCanvas
                renderState={renderState}
                cellTypes={
                    options.cellTypes ?? [cellType("markdown", "primary")]
                }
                sendMessagesToVscode={(message) =>
                    posted.push(message as Invocation)
                }
                cellRenderer={
                    new CellsDrawnAs(
                        options.cellDrawings ?? CELL_DRAWINGS,
                        options.storyAnnotationsSelected ?? {},
                    )
                }
            />,
        );
    });
    const selectsTheStoryAnnotations = document.querySelector(
        ".test-select-the-story-annotations",
    );
    if (selectsTheStoryAnnotations !== null) {
        await click(selectsTheStoryAnnotations);
    }
}

export function insertMenus(): Element[] {
    return [
        ...document.querySelectorAll(".author-file-editor-insert-cell-menu"),
    ];
}

export function listItems(): Element[] {
    return [
        ...document.querySelectorAll(
            ".author-file-editor-manuscript-pane > ul > li",
        ),
    ];
}

export async function click(element: Element): Promise<void> {
    await React.act(async () => {
        element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
}
