import * as React from "react";
import * as AuthorFileEditorFindBar from "../AuthorFileEditorFindBar";
import * as AuthorFileEditorMainMenu from "../AuthorFileEditorMainMenu";
import * as AuthorFileEditorPartAndChapterInView from "../AuthorFileEditorPartAndChapterInView";
import * as AuthorFileEditorStoryGeneration from "../AuthorFileEditorStoryGeneration";
import * as AuthorFileEditorSuggestionNavigator from "../AuthorFileEditorSuggestionNavigator";
import type * as AuthorFileEditorCommandCards from "../author_file_editor_command_cards";
import * as CellZoomController from "../../controllers/cell_zoom_controller";
import type * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as StoryGeneration from "../../../vscode_runtime/story_generation/story_generation";
import type * as Cell from "authordoc/storydoc/cell";
import type * as StorySections from "authordoc/story_sections";
import * as AuthorFileEditorCellInView from "./author_file_editor_cell_in_view";
import * as AuthorFileEditorCommandSelection from "./author_file_editor_command_selection";

interface MainMenuProps {
    commands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[];
    cells: Cell.Cell[];
    sections: StorySections.Section<Cell.Cell>[];
    wordsInTheDocument: number;
    storyGeneration: StoryGeneration.StoryGeneration | null;
    find: AuthorFileEditorFindBar.WhatTheAuthorFileEditorIsFinding;
    canvas: React.RefObject<HTMLDivElement | null>;
    manuscriptCells: React.RefObject<HTMLUListElement | null>;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function MainMenu({
    commands,
    cells,
    sections,
    wordsInTheDocument,
    storyGeneration,
    find,
    canvas,
    manuscriptCells,
    sendMessagesToVscode,
}: MainMenuProps) {
    const mainMenuCommands =
        AuthorFileEditorCommandSelection.selectMainMenuCommands(
            commands,
            cells,
        );
    const cellsWithASuggestion = cells.filter((cell) => cell.hasSuggestion());
    const suggestionsLeft = cellsWithASuggestion.length;
    const cellIdInView =
        AuthorFileEditorCellInView.useAuthorFileEditorCellInView(
            manuscriptCells,
            sections,
        );
    const suggestionShown = React.useRef<string | null>(null);

    function bringTheSuggestionIntoView(step: number): void {
        const framesFound =
            canvas.current?.querySelectorAll("[data-suggestion-id]") ?? [];
        const framesOnThePage = [...framesFound];
        const count = framesOnThePage.length;
        if (count === 0) {
            return;
        }
        const idsOnThePage = framesOnThePage.map((frame) =>
            frame.getAttribute("data-suggestion-id"),
        );
        const standingOfTheOneShown = idsOnThePage.indexOf(
            suggestionShown.current,
        );
        const from =
            standingOfTheOneShown === -1
                ? step > 0
                    ? -1
                    : 0
                : standingOfTheOneShown;
        const shown = (from + step + count) % count;
        const cellIdOfTheSuggestion = idsOnThePage[shown];
        suggestionShown.current = cellIdOfTheSuggestion;
        if (cellIdOfTheSuggestion === null) {
            return;
        }
        CellZoomController.CellZoomController.zoomOnCell(cellIdOfTheSuggestion);
    }

    return (
        <AuthorFileEditorMainMenu.AuthorFileEditorMainMenu
            commands={mainMenuCommands}
            sendMessagesToVscode={sendMessagesToVscode}
        >
            <AuthorFileEditorSuggestionNavigator.AuthorFileEditorSuggestionNavigator
                suggestionsLeft={suggestionsLeft}
                goToThePreviousSuggestion={() => bringTheSuggestionIntoView(-1)}
                goToTheNextSuggestion={() => bringTheSuggestionIntoView(1)}
            />
            <AuthorFileEditorPartAndChapterInView.AuthorFileEditorPartAndChapterInView
                cells={cells}
                cellIdInView={cellIdInView}
                wordsInTheDocument={wordsInTheDocument}
            />
            <AuthorFileEditorFindBar.AuthorFileEditorFindBar find={find} />
            <AuthorFileEditorStoryGeneration.AuthorFileEditorStoryGeneration
                storyGeneration={storyGeneration}
                suggestionsLeft={suggestionsLeft}
                sendMessagesToVscode={sendMessagesToVscode}
            />
        </AuthorFileEditorMainMenu.AuthorFileEditorMainMenu>
    );
}
