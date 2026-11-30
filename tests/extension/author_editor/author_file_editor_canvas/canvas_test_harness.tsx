import { act, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { AuthorFileEditorCanvas } from "../../../../extension/webview/author_editor/author_file_editor_canvas/AuthorFileEditorCanvas";
import {
    useAuthorFileEditorSelection,
    type StoryAnnotationSelected,
} from "../../../../extension/webview/author_editor/AuthorFileEditorSelectionFence";
import { WebviewRenderState } from "../../../../extension/vscode_runtime/webview_commands/webview_render_state";
import type { StoryGeneration } from "../../../../extension/vscode_runtime/story_generation/story_generation";
import type { StoryTextSpan } from "authordoc/iterators/story_words_iterator";
import type { AuthorDocumentCellType } from "../../../../extension/vscode_runtime/runtime_commands/author_document_cell_types";
import type { WebviewAuthorDocumentCommandCard } from "../../../../extension/webview/author_editor/author_file_editor_command_cards";
import { AboutCell } from "authordoc/cells/about_cell";
import { BlurbCell } from "authordoc/cells/blurb_cell";
import type { Cell } from "authordoc/cells/cell";
import type { CellVisitor } from "authordoc/cells/cell_visitor";
import { ChapterCell } from "authordoc/cells/chapter_cell";
import { CharacterCell } from "authordoc/cells/character_cell";
import type { DisclaimerCell } from "authordoc/cells/disclaimer_cell";
import type { DividerCell } from "authordoc/cells/divider_cell";
import type { ImageCell } from "authordoc/cells/image_cell";
import { MarkdownCell } from "authordoc/cells/markdown_cell";
import type { NoteCell } from "authordoc/cells/note_cell";
import { PartCell } from "authordoc/cells/part_cell";
import { PlaceCell } from "authordoc/cells/place_cell";
import { PlotCell } from "authordoc/cells/plot_cell";
import type { RecapCell } from "authordoc/cells/recap_cell";
import { SalientConceptCell } from "authordoc/cells/salient_concept_cell";
import type { TableOfContentsCell } from "authordoc/cells/table_of_contents_cell";
import type { TitlePageCell } from "authordoc/cells/title_page_cell";
import type { UnknownCell } from "authordoc/cells/unknown_cell";
import { CellHeaderChanged } from "authordoc/changes/cell_header_changed";
import { AuthorDocDiff } from "authordoc/diff";
import { Suggestion } from "authordoc/suggestion";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

interface Invocation {
    type: string;
    commandName: string;
    commandArguments: Record<string, unknown>;
}

export const posted: Invocation[] = [];

export function markdownCell(source: string, id = source): MarkdownCell {
    return new MarkdownCell(source, false, null, id);
}

export function suggestionThatFolds(source: string): Suggestion {
    const unfolded = markdownCell(source);
    const folded = new MarkdownCell(source, true, null, source);
    const headerChanged = new CellHeaderChanged(unfolded, folded);
    const diff = new AuthorDocDiff([headerChanged]);
    const suggestion = new Suggestion(source, diff);
    return suggestion;
}

export type CellDrawings = Partial<Record<string, (cell: Cell) => ReactNode>>;

function SelectsTheStoryAnnotations({
    storyAnnotationsSelected,
}: {
    storyAnnotationsSelected: Record<string, StoryAnnotationSelected>;
}) {
    const selection = useAuthorFileEditorSelection();
    return createPortal(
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

class CellsDrawnAs implements CellVisitor<ReactNode> {
    constructor(
        private readonly drawings: CellDrawings,
        private readonly storyAnnotationsSelected: Record<
            string,
            StoryAnnotationSelected
        >,
    ) {}

    visitMarkdown(cell: MarkdownCell): ReactNode {
        return this.drawn(cell);
    }

    visitChapter(cell: ChapterCell): ReactNode {
        return this.drawn(cell);
    }

    visitPart(cell: PartCell): ReactNode {
        return this.drawn(cell);
    }

    visitDivider(cell: DividerCell): ReactNode {
        return this.drawn(cell);
    }

    visitTitlePage(cell: TitlePageCell): ReactNode {
        return this.drawn(cell);
    }

    visitImage(cell: ImageCell): ReactNode {
        return this.drawn(cell);
    }

    visitTableOfContents(cell: TableOfContentsCell): ReactNode {
        return this.drawn(cell);
    }

    visitDisclaimer(cell: DisclaimerCell): ReactNode {
        return this.drawn(cell);
    }

    visitAbout(cell: AboutCell): ReactNode {
        return this.drawn(cell);
    }

    visitBlurb(cell: BlurbCell): ReactNode {
        return this.drawn(cell);
    }

    visitNote(cell: NoteCell): ReactNode {
        return this.drawn(cell);
    }

    visitRecap(cell: RecapCell): ReactNode {
        return this.drawn(cell);
    }

    visitSalientConcept(cell: SalientConceptCell): ReactNode {
        return this.drawn(cell);
    }

    visitPlot(cell: PlotCell): ReactNode {
        return this.drawn(cell);
    }

    visitCharacter(cell: CharacterCell): ReactNode {
        return this.drawn(cell);
    }

    visitPlace(cell: PlaceCell): ReactNode {
        return this.drawn(cell);
    }

    visitUnknown(cell: UnknownCell): ReactNode {
        return this.drawn(cell);
    }

    private drawn(cell: Cell): ReactNode {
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
): WebviewAuthorDocumentCommandCard {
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
): AuthorDocumentCellType {
    return {
        cellKind,
        menuLabel: cellKind,
        insertMenuGroup,
    };
}

export async function mountCanvas(options: {
    cells?: Cell[];
    commands?: WebviewAuthorDocumentCommandCard[];
    cellTypes?: AuthorDocumentCellType[];
    cellDrawings?: CellDrawings;
    storyAnnotationsSelected?: Record<string, StoryAnnotationSelected>;
    storyTextShown?: StoryTextSpan | null;
    storyGeneration?: StoryGeneration | null;
    suggestions?: Suggestion[];
}): Promise<void> {
    posted.length = 0;
    document.body.innerHTML = "";
    const container = document.createElement("div");
    document.body.append(container);
    const renderState = new WebviewRenderState().with({
        cells: options.cells ?? [],
        commands: options.commands ?? [INSERT_COMMAND],
        storyTextShown: options.storyTextShown ?? null,
        storyGeneration: options.storyGeneration ?? null,
        suggestions: options.suggestions ?? [],
    });
    await act(async () => {
        createRoot(container).render(
            <AuthorFileEditorCanvas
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
    await act(async () => {
        element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
}
