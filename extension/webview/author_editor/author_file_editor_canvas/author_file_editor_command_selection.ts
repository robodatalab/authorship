import * as AuthorFileEditorCell from "../AuthorFileEditorCell";
import type * as AuthorFileEditorCommandCards from "../author_file_editor_command_cards";
import type * as Cell from "authordoc/storydoc/cell";

const CELL_BUTTON_GROUP = "cell";

const INSERT_BUTTON_GROUP = "insert";

export function selectCellCommands(
    commands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[],
): AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[] {
    const cellCommands = commands.filter(
        (command) => command.buttonGroup === CELL_BUTTON_GROUP,
    );
    return cellCommands;
}

export function selectInsertCommand(
    commands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[],
): AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard | undefined {
    const insertCommand = commands.find(
        (command) => command.buttonGroup === INSERT_BUTTON_GROUP,
    );
    return insertCommand;
}

export function selectMainMenuCommands(
    commands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[],
    cells: Cell.Cell[],
): AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[] {
    function everyCellIsDrawnOn(
        command: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard,
    ): boolean {
        return (
            cells.length > 0 &&
            cells.every((cell) =>
                AuthorFileEditorCell.isDrawnOnCell(command, cell.getFolded()),
            )
        );
    }

    function theOneOfItsGroupTheDocumentCallsFor(
        command: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard,
    ): boolean {
        const asksAboutTheCells = commands.filter(
            (other) =>
                other.buttonGroup === command.buttonGroup &&
                other.drawnWhenTheCellIsFolded !== undefined,
        );
        return (
            (asksAboutTheCells.find(everyCellIsDrawnOn) ??
                asksAboutTheCells[0]) === command
        );
    }

    return commands.filter(
        (command) =>
            command.buttonGroup !== CELL_BUTTON_GROUP &&
            command.buttonGroup !== INSERT_BUTTON_GROUP &&
            command.runsCellsOfKind === undefined &&
            (command.drawnWhenTheCellIsFolded === undefined ||
                theOneOfItsGroupTheDocumentCallsFor(command)),
    );
}
