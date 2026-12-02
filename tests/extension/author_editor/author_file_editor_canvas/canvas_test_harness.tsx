import * as React from "react";
import * as ReactDom from "react-dom";
import * as ReactDomClient from "react-dom/client";
import * as AuthorFileEditorCanvas from "../../../../extension/webview/author_editor/author_file_editor_canvas/AuthorFileEditorCanvas";
import * as AuthorFileEditorSelectionFence from "../../../../extension/webview/author_editor/AuthorFileEditorSelectionFence";
import * as WebviewRenderState from "../../../../extension/vscode_runtime/webview_commands/webview_render_state";
import type * as StoryGeneration from "../../../../extension/vscode_runtime/story_generation/story_generation";
import type * as AuthorDocumentCellTypes from "../../../../extension/vscode_runtime/runtime_commands/author_document_cell_types";
import type * as AuthorFileEditorCommandCards from "../../../../extension/webview/author_editor/author_file_editor_command_cards";
import * as AboutCell from "authordoc/cells/about_cell";
import * as BlurbCell from "authordoc/cells/blurb_cell";
import type * as Cell from "authordoc/cells/cell";
import type * as CellVisitor from "authordoc/cells/cell_visitor";
import * as ChapterCell from "authordoc/cells/chapter_cell";
import * as CharacterCell from "authordoc/cells/character_cell";
import type * as DisclaimerCell from "authordoc/cells/disclaimer_cell";
import type * as DividerCell from "authordoc/cells/divider_cell";
import type * as ImageCell from "authordoc/cells/image_cell";
import * as MarkdownCell from "authordoc/cells/markdown_cell";
import type * as NoteCell from "authordoc/cells/note_cell";
import * as PartCell from "authordoc/cells/part_cell";
import * as PlaceCell from "authordoc/cells/place_cell";
import * as PlotCell from "authordoc/cells/plot_cell";
import type * as RecapCell from "authordoc/cells/recap_cell";
import * as SalientConceptCell from "authordoc/cells/salient_concept_cell";
import type * as TableOfContentsCell from "authordoc/cells/table_of_contents_cell";
import type * as TitlePageCell from "authordoc/cells/title_page_cell";
import type * as UnknownCell from "authordoc/cells/unknown_cell";
import * as CellHeaderChanged from "authordoc/changes/cell_header_changed";
import * as Diff from "authordoc/diff";
import * as Suggestion from "authordoc/suggestion";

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
    return new MarkdownCell.MarkdownCell(source, false, null, id);
}

export function suggestionThatFolds(source: string): Suggestion.Suggestion {
    const unfolded = markdownCell(source);
    const folded = new MarkdownCell.MarkdownCell(source, true, null, source);
    const headerChanged = new CellHeaderChanged.CellHeaderChanged(
        unfolded,
        folded,
    );
    const diff = new Diff.AuthorDocDiff([headerChanged]);
    const suggestion = new Suggestion.Suggestion(source, diff);
    return suggestion;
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

// TODO: authordoc is sunsetting its cell visitors, so this class will need to
// be refactored into a different construct.
class CellsDrawnAs implements CellVisitor.CellVisitor<React.ReactNode> {
    constructor(
        private readonly drawings: CellDrawings,
        private readonly storyAnnotationsSelected: Record<
            string,
            AuthorFileEditorSelectionFence.StoryAnnotationSelected
        >,
    ) {}

    visitMarkdown(cell: MarkdownCell.MarkdownCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitChapter(cell: ChapterCell.ChapterCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitPart(cell: PartCell.PartCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitDivider(cell: DividerCell.DividerCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitTitlePage(cell: TitlePageCell.TitlePageCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitImage(cell: ImageCell.ImageCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitTableOfContents(
        cell: TableOfContentsCell.TableOfContentsCell,
    ): React.ReactNode {
        return this.drawn(cell);
    }

    visitDisclaimer(cell: DisclaimerCell.DisclaimerCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitAbout(cell: AboutCell.AboutCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitBlurb(cell: BlurbCell.BlurbCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitNote(cell: NoteCell.NoteCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitRecap(cell: RecapCell.RecapCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitSalientConcept(
        cell: SalientConceptCell.SalientConceptCell,
    ): React.ReactNode {
        return this.drawn(cell);
    }

    visitPlot(cell: PlotCell.PlotCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitCharacter(cell: CharacterCell.CharacterCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitPlace(cell: PlaceCell.PlaceCell): React.ReactNode {
        return this.drawn(cell);
    }

    visitUnknown(cell: UnknownCell.UnknownCell): React.ReactNode {
        return this.drawn(cell);
    }

    private drawn(cell: Cell.Cell): React.ReactNode {
        const drawing = this.drawings[cell.kind];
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
    markdown: (cell) => <div className="test-cell">{cell.source}</div>,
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
    suggestions?: Suggestion.Suggestion[];
}): Promise<void> {
    posted.length = 0;
    document.body.innerHTML = "";
    const container = document.createElement("div");
    document.body.append(container);
    const renderState = new WebviewRenderState.WebviewRenderState().with({
        cells: options.cells ?? [],
        commands: options.commands ?? [INSERT_COMMAND],
        storyGeneration: options.storyGeneration ?? null,
        suggestions: options.suggestions ?? [],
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
