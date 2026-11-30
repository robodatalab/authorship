import { useState } from "react";
import type { AuthorDocumentCellType } from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import { AuthorFileEditorInsertCellMenuButton } from "./AuthorFileEditorInsertCellMenuButton";
import type { SendMessagesToVscode } from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import type { WebviewAuthorDocumentCommandCard } from "../author_file_editor_command_cards";

const PRIMARY_INSERT_MENU_GROUP = "primary";

interface AuthorFileEditorInsertCellMenuProps {
    insertCommand?: WebviewAuthorDocumentCommandCard;
    cellTypes: AuthorDocumentCellType[];
    cellKindHighlighted: string | null;
    insertBeforeCellId: string | null;
    sendMessagesToVscode: SendMessagesToVscode;
}

export function AuthorFileEditorInsertCellMenu({
    insertCommand,
    cellTypes,
    cellKindHighlighted,
    insertBeforeCellId,
    sendMessagesToVscode,
}: AuthorFileEditorInsertCellMenuProps) {
    const [everyKindIsShown, showEveryKind] = useState(false);

    if (!insertCommand) {
        return null;
    }

    const cellTypesAlwaysShown = cellTypes.filter(
        (cellType) => cellType.insertMenuGroup === PRIMARY_INSERT_MENU_GROUP,
    );
    const cellTypesBehindTheEllipsis = cellTypes.filter(
        (cellType) => cellType.insertMenuGroup !== PRIMARY_INSERT_MENU_GROUP,
    );

    const holdsTheKindHighlighted = cellTypes.some(
        (cellType) => cellType.cellKind === cellKindHighlighted,
    );

    return (
        <div
            className={
                holdsTheKindHighlighted
                    ? "author-file-editor-insert-cell-menu author-file-editor-insert-cell-menu-highlighted"
                    : "author-file-editor-insert-cell-menu"
            }
        >
            {cellTypesAlwaysShown.map((cellType) => (
                <AuthorFileEditorInsertCellMenuButton
                    key={cellType.cellKind}
                    insertCommand={insertCommand}
                    cellType={cellType}
                    isHighlighted={cellType.cellKind === cellKindHighlighted}
                    insertBeforeCellId={insertBeforeCellId}
                    sendMessagesToVscode={sendMessagesToVscode}
                />
            ))}
            {cellTypesBehindTheEllipsis.length > 0 && (
                <div className="author-file-editor-insert-cell-menu-overflow">
                    <button
                        type="button"
                        className="author-file-editor-insert-cell-menu-button"
                        title="Add any kind of section here"
                        aria-label="Add any kind of section here"
                        aria-expanded={everyKindIsShown}
                        onClick={() => showEveryKind(!everyKindIsShown)}
                    >
                        <i className="codicon codicon-ellipsis" />
                    </button>
                    {everyKindIsShown && (
                        <div className="author-file-editor-insert-cell-menu-dropdown">
                            {cellTypesBehindTheEllipsis.map((cellType) => (
                                <AuthorFileEditorInsertCellMenuButton
                                    key={cellType.cellKind}
                                    insertCommand={insertCommand}
                                    cellType={cellType}
                                    isHighlighted={
                                        cellType.cellKind ===
                                        cellKindHighlighted
                                    }
                                    insertBeforeCellId={insertBeforeCellId}
                                    sendMessagesToVscode={sendMessagesToVscode}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
