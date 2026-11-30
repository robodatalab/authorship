import type { AuthorDocumentCellType } from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import type { SendMessagesToVscode } from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import { invokeAuthorDocumentCommand } from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import type { WebviewAuthorDocumentCommandCard } from "../author_file_editor_command_cards";

interface AuthorFileEditorInsertCellMenuButtonProps {
    insertCommand: WebviewAuthorDocumentCommandCard;
    cellType: AuthorDocumentCellType;
    isHighlighted: boolean;
    insertBeforeCellId: string | null;
    sendMessagesToVscode: SendMessagesToVscode;
}

export function AuthorFileEditorInsertCellMenuButton({
    insertCommand,
    cellType,
    isHighlighted,
    insertBeforeCellId,
    sendMessagesToVscode,
}: AuthorFileEditorInsertCellMenuButtonProps) {
    const kindAdded = cellType.menuLabel.toLowerCase();
    const button = (
        <button
            type="button"
            className={
                isHighlighted
                    ? "author-file-editor-insert-cell-menu-button author-file-editor-insert-cell-menu-button-highlighted"
                    : "author-file-editor-insert-cell-menu-button"
            }
            title={`Add a ${kindAdded} section here`}
            onClick={() =>
                invokeAuthorDocumentCommand(
                    sendMessagesToVscode,
                    insertCommand.commandName,
                    {
                        beforeCellId: insertBeforeCellId,
                        cellKind: cellType.cellKind,
                    },
                )
            }
        >
            <i className={insertCommand.iconClassName} />
            {cellType.menuLabel}
        </button>
    );
    if (!isHighlighted) {
        return button;
    }
    return (
        <span className="author-file-editor-insert-cell-menu-button-pointed-at">
            {button}
            <span
                className="author-file-editor-insert-cell-menu-bubble"
                role="tooltip"
            >
                {`Add every ${kindAdded} your story needs here, then press Continue`}
            </span>
        </span>
    );
}
