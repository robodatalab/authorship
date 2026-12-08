import * as React from "react";
import * as AuthorFileEditorFindBar from "../AuthorFileEditorFindBar";
import * as AuthorFileEditorSelectionFence from "../AuthorFileEditorSelectionFence";
import * as VisualStorySidebar from "../VisualStorySidebar";
import type * as AuthorDocumentCellTypes from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import type * as FindInTheDocument from "../../../vscode_runtime/runtime_commands/find_in_the_document";
import type * as WebviewRenderState from "../../../vscode_runtime/webview_render_state";
import * as CellZoomController from "../../controllers/cell_zoom_controller";
import type * as Cell from "authordoc/storydoc/cell";
import * as Parser from "authordoc/storydoc/parser";
import * as StorySections from "authordoc/story_sections";
import * as Storydoc from "authordoc/storydoc";
import * as MultiEditorRenderTextLocator from "../../markdown/MultiEditorRenderTextLocator";
import * as SingleActiveMarkdownEditorController from "../../markdown/SingleActiveMarkdownEditorController";
import * as MainMenu from "./MainMenu";
import * as AuthorFileEditorCellList from "./AuthorFileEditorCellList";
import * as AuthorFileEditorManuscriptPane from "./AuthorFileEditorManuscriptPane";
import * as MetadataPane from "./MetadataPane";
import * as PaneSplitter from "./PaneSplitter";
import * as AuthorFileEditorCommandSelection from "./author_file_editor_command_selection";
import * as PaneOfCellKind from "./pane_of_cell_kind";
import type * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import "./AuthorFileEditorCanvas.css";

export interface CellRenderer {
    render(cell: Cell.Cell): React.ReactNode;
}

interface AuthorFileEditorCanvasProps {
    renderState: WebviewRenderState.WebviewRenderState;
    cellTypes: AuthorDocumentCellTypes.AuthorDocumentCellType[];
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
    cellRenderer: CellRenderer;
}

export function AuthorFileEditorCanvas({
    renderState,
    cellTypes,
    sendMessagesToVscode,
    cellRenderer,
}: AuthorFileEditorCanvasProps) {
    const {
        cells,
        commands,
        findMatches,
        wordsInTheDocument,
        storyGeneration,
    } = renderState;
    const cellCommands =
        AuthorFileEditorCommandSelection.selectCellCommands(commands);
    const insertCommand =
        AuthorFileEditorCommandSelection.selectInsertCommand(commands);
    const authorDocument = React.useMemo(
        () => Storydoc.Document.fromCells(cells),
        [cells],
    );
    const authorDocumentCells = React.useMemo(
        () => [...authorDocument.cells],
        [authorDocument],
    );
    const sections = React.useMemo(
        () => StorySections.cellsBySection(authorDocumentCells),
        [authorDocumentCells],
    );

    const canvasDrawn = React.useRef<HTMLDivElement>(null);
    const cellsOnThePage = React.useRef<HTMLUListElement>(null);
    const metadataOnThePage = React.useRef<HTMLUListElement>(null);
    const [metadataPaneWidth, resizeTheMetadataPane] = React.useState<
        number | null
    >(null);
    const columnsOfThePanesResized =
        metadataPaneWidth === null
            ? undefined
            : `${metadataPaneWidth}px auto minmax(0, 1fr) auto`;

    const find = AuthorFileEditorFindBar.useAuthorFileEditorFind(
        findMatches,
        sendMessagesToVscode,
    );

    const findMatchesByCellId = React.useMemo(() => {
        const byCellId = new Map<
            string,
            FindInTheDocument.AuthorFileEditorFindMatch[]
        >();
        for (const match of find.found) {
            byCellId.set(match.cellId, [
                ...(byCellId.get(match.cellId) ?? []),
                match,
            ]);
        }
        return byCellId;
    }, [find.found]);

    const shownByTheStoryGeneration = storyGeneration?.asked?.shown;
    const cellKindTheAuthorIsToReview =
        shownByTheStoryGeneration?.kind === "cells"
            ? shownByTheStoryGeneration.cellKind
            : null;

    React.useEffect(() => {
        const firstOfTheKind =
            authorDocumentCells.find((cell) => {
                const cellAsWritten = cell.serialize();
                const cellKind = Parser.deserializeKind(cellAsWritten);
                return cellKind === cellKindTheAuthorIsToReview;
            }) ?? null;
        if (firstOfTheKind === null) {
            return;
        }
        CellZoomController.CellZoomController.zoomOnCell(
            firstOfTheKind.uniqueId,
        );
    }, [storyGeneration?.asked?.stage]);

    const cellKindTheAuthorIsToAdd =
        shownByTheStoryGeneration?.kind === "command" &&
        shownByTheStoryGeneration.commandName === insertCommand?.commandName
            ? shownByTheStoryGeneration.cellKind
            : null;

    function cellListOfThePane(
        pane: string,
        list: React.RefObject<HTMLUListElement | null>,
    ): React.ReactNode {
        return (
            <AuthorFileEditorCellList.AuthorFileEditorCellList
                pane={pane}
                list={list}
                renderState={renderState}
                authorDocument={authorDocument}
                sections={sections}
                cellTypes={cellTypes}
                cellRenderer={cellRenderer}
                cellCommands={cellCommands}
                insertCommand={insertCommand}
                cellKindTheAuthorIsToAdd={cellKindTheAuthorIsToAdd}
                findMatchesByCellId={findMatchesByCellId}
                currentFindMatch={find.current}
                sendMessagesToVscode={sendMessagesToVscode}
            />
        );
    }

    const metadataCells = cellListOfThePane(
        PaneOfCellKind.METADATA_PANE,
        metadataOnThePage,
    );
    const manuscriptCells = cellListOfThePane(
        PaneOfCellKind.MANUSCRIPT_PANE,
        cellsOnThePage,
    );

    return (
        <AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
            <SingleActiveMarkdownEditorController.SingleActiveMarkdownEditorController>
                <MultiEditorRenderTextLocator.MultiEditorRenderTextLocator>
                    <div
                        className="author-file-editor-canvas"
                        ref={canvasDrawn}
                        style={{
                            gridTemplateColumns: columnsOfThePanesResized,
                        }}
                    >
                        <MainMenu.MainMenu
                            commands={commands}
                            cells={authorDocumentCells}
                            sections={sections}
                            wordsInTheDocument={wordsInTheDocument}
                            storyGeneration={storyGeneration}
                            find={find}
                            canvas={canvasDrawn}
                            manuscriptCells={cellsOnThePage}
                            sendMessagesToVscode={sendMessagesToVscode}
                        />
                        <MetadataPane.MetadataPane story={authorDocument}>
                            {metadataCells}
                        </MetadataPane.MetadataPane>
                        <PaneSplitter.PaneSplitter
                            canvas={canvasDrawn}
                            onMetadataPaneResized={resizeTheMetadataPane}
                        />
                        <AuthorFileEditorManuscriptPane.AuthorFileEditorManuscriptPane>
                            {manuscriptCells}
                        </AuthorFileEditorManuscriptPane.AuthorFileEditorManuscriptPane>
                        <VisualStorySidebar.VisualStorySidebar
                            renderState={renderState}
                            scrolledList={cellsOnThePage}
                        />
                    </div>
                </MultiEditorRenderTextLocator.MultiEditorRenderTextLocator>
            </SingleActiveMarkdownEditorController.SingleActiveMarkdownEditorController>
        </AuthorFileEditorSelectionFence.AuthorFileEditorSelectionFence>
    );
}
