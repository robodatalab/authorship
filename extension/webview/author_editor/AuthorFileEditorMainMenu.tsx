import * as React from "react";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as AuthorFileEditorCommandCards from "./author_file_editor_command_cards";
import "./AuthorFileEditorMainMenu.css";

interface AuthorFileEditorMainMenuProps {
    commands: AuthorFileEditorCommandCards.WebviewAuthorDocumentCommandCard[];
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
    children?: React.ReactNode;
}

export function AuthorFileEditorMainMenu({
    commands,
    sendMessagesToVscode,
    children,
}: AuthorFileEditorMainMenuProps) {
    const buttonGroups = [
        ...new Set(commands.map((command) => command.buttonGroup)),
    ];

    return (
        <nav className="author-file-editor-main-menu">
            {buttonGroups.map((buttonGroup, buttonGroupIndex) => (
                <React.Fragment key={buttonGroup}>
                    {buttonGroupIndex > 0 && (
                        <span className="author-file-editor-main-menu-divider" />
                    )}
                    {commands
                        .filter(
                            (command) => command.buttonGroup === buttonGroup,
                        )
                        .map((command) => (
                            <button
                                key={command.iconClassName}
                                type="button"
                                className="author-file-editor-main-menu-tool"
                                title={command.tooltip}
                                aria-label={command.tooltip}
                                onClick={() =>
                                    SendRuntimeCommands.invokeAuthorDocumentCommand(
                                        sendMessagesToVscode,
                                        command.commandName,
                                        {},
                                    )
                                }
                            >
                                <i className={command.iconClassName} />
                            </button>
                        ))}
                </React.Fragment>
            ))}
            {children}
        </nav>
    );
}
