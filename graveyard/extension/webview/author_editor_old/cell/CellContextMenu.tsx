import * as ReactBootstrap from "react-bootstrap";
import type * as AuthorDocumentCellTypes from "../../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as AuthorFileEditorCommandCards from "../author_file_editor_command_cards";

const PRIMARY_INSERT_MENU_GROUP = "primary";

interface AuthorFileEditorInsertCellMenuProps {
    insertCommand?: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard;
    cellTypes: AuthorDocumentCellTypes.AuthorDocumentCellType[];
    cellKindHighlighted: string | null;
    insertBeforeCellId: string | null;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function CellContextMenu({
    insertCommand,
    cellTypes,
    cellKindHighlighted,
    insertBeforeCellId,
    sendMessagesToVscode,
}: AuthorFileEditorInsertCellMenuProps) {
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

    function addCellOfKind(cellKind: string): void {
        SendRuntimeCommands.invokeAuthorDocumentCommand(
            sendMessagesToVscode,
            insertCommand!.commandName,
            { beforeCellId: insertBeforeCellId, cellKind },
        );
    }

    return (
        <div
            className={
                holdsTheKindHighlighted
                    ? "author-file-editor-insert-cell-menu author-file-editor-insert-cell-menu-highlighted"
                    : "author-file-editor-insert-cell-menu"
            }
        >
            {cellTypesAlwaysShown.map((cellType) => (
                <ReactBootstrap.OverlayTrigger
                    key={cellType.cellKind}
                    show={cellType.cellKind === cellKindHighlighted}
                    placement="bottom"
                    transition={false}
                    overlay={
                        <ReactBootstrap.Tooltip>
                            {`Add every ${cellType.menuLabel.toLowerCase()} your story needs here, then press Continue`}
                        </ReactBootstrap.Tooltip>
                    }
                >
                    <ReactBootstrap.Button
                        size="sm"
                        className="py-0"
                        variant={
                            cellType.cellKind === cellKindHighlighted
                                ? "primary"
                                : "outline-secondary"
                        }
                        title={`Add a ${cellType.menuLabel.toLowerCase()} section here`}
                        onClick={() => addCellOfKind(cellType.cellKind)}
                    >
                        <i className={insertCommand.iconClassName} />
                        {cellType.menuLabel}
                    </ReactBootstrap.Button>
                </ReactBootstrap.OverlayTrigger>
            ))}
            {cellTypesBehindTheEllipsis.length > 0 && (
                <ReactBootstrap.Dropdown>
                    <ReactBootstrap.Dropdown.Toggle
                        size="sm"
                        className="py-0"
                        variant="outline-secondary"
                        title="Add any kind of section here"
                        aria-label="Add any kind of section here"
                    >
                        <i className="codicon codicon-ellipsis" />
                    </ReactBootstrap.Dropdown.Toggle>
                    <ReactBootstrap.Dropdown.Menu>
                        {cellTypesBehindTheEllipsis.map((cellType) => (
                            <ReactBootstrap.Dropdown.Item
                                key={cellType.cellKind}
                                as="button"
                                active={
                                    cellType.cellKind === cellKindHighlighted
                                }
                                title={`Add a ${cellType.menuLabel.toLowerCase()} section here`}
                                onClick={() => addCellOfKind(cellType.cellKind)}
                            >
                                <i className={insertCommand.iconClassName} />
                                {cellType.menuLabel}
                            </ReactBootstrap.Dropdown.Item>
                        ))}
                    </ReactBootstrap.Dropdown.Menu>
                </ReactBootstrap.Dropdown>
            )}
        </div>
    );
}
