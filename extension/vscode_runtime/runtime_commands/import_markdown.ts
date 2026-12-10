import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import type * as RuntimeCommand from "./runtime_command";
import * as Exporter from "../markdown/exporter";
import * as Storydoc from "authordoc/storydoc";

export const IMPORT_MARKDOWN = "importMarkdown";

export class ImportMarkdownCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): ImportMarkdownCommand {
        const command = new ImportMarkdownCommand();
        return command;
    }

    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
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
        await session.modifyDocumentAsync(async () => {
            const manuscriptBytes =
                await vscode.workspace.fs.readFile(manuscript);
            const markdown = new TextDecoder().decode(manuscriptBytes);
            const importedText = Exporter.fromMarkdown(markdown);
            const importedDocument = Storydoc.Document.deserialize(
                importedText,
                session.uri.fsPath,
            );
            return importedDocument;
        });
        await session.save(session.uri);
        void vscode.window.showInformationMessage(
            `Imported ${vscode.workspace.asRelativePath(manuscript)} into ${vscode.workspace.asRelativePath(session.uri)}`,
        );
    }
}
