import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as vscode from "vscode";

import type * as RuntimeCommand from "./runtime_command";
import * as Exporter from "../markdown/exporter";

export const IMPORT_MARKDOWN = "importMarkdown";

export class ImportMarkdownCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): ImportMarkdownCommand {
        const command = new ImportMarkdownCommand();
        return command;
    }

    async invoke(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
    ): Promise<void> {
        const chosenFiles = await vscode.window.showOpenDialog({
            title: "Import Markdown",
            openLabel: "Import",
            defaultUri: vscode.Uri.joinPath(session.uri, ".."),
            canSelectFiles: true,
            canSelectFolders: false,
            canSelectMany: false,
            filters: {
                Markdown: ["md", "markdown", "mdown", "txt"],
                "All Files": ["*"],
            },
        });
        if (!chosenFiles || chosenFiles.length === 0) {
            return;
        }
        const manuscript = chosenFiles[0];
        const answer = await vscode.window.showWarningMessage(
            `Replace everything in ${vscode.workspace.asRelativePath(session.uri)} with ${vscode.workspace.asRelativePath(manuscript)}?`,
            { modal: true },
            "Replace",
        );
        if (answer !== "Replace") {
            return;
        }
        const manuscriptBytes = await vscode.workspace.fs.readFile(manuscript);

        session?.importDocumentFromText(
            Exporter.fromMarkdown(new TextDecoder().decode(manuscriptBytes)),
        );
        await session?.writeTheDocumentToItsFile();
        void vscode.window.showInformationMessage(
            `Imported ${vscode.workspace.asRelativePath(manuscript)} into ${vscode.workspace.asRelativePath(session.uri)}`,
        );
    }
}
