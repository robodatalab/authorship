import { Fragment } from "react";
import type { ReactNode } from "react";
import {
    invokeAuthorDocumentCommand,
    type SendMessagesToVscode,
} from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import { type WebviewAuthorDocumentCommandCard } from "./author_file_editor_command_cards";
import "./AuthorFileEditorMainMenu.css";

interface AuthorFileEditorMainMenuProps {
    commands: WebviewAuthorDocumentCommandCard[];
    sendMessagesToVscode: SendMessagesToVscode;
    children?: ReactNode;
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
                <Fragment key={buttonGroup}>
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
                                    invokeAuthorDocumentCommand(
                                        sendMessagesToVscode,
                                        command.commandName,
                                        {},
                                    )
                                }
                            >
                                <i className={command.iconClassName} />
                            </button>
                        ))}
                </Fragment>
            ))}
            {children}
        </nav>
    );
}
