import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import * as Exporter from "../../markdown/exporter";

function markdownFileBeside(authorFile: vscode.Uri): vscode.Uri {
    return authorFile.with({
        path: authorFile.path.replace(/\.author$/i, "") + ".md",
    });
}

@CommandSerialization.registerCommand
export class ExportMarkdownCommand implements RuntimeCommand.RuntimeCommand {
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const manuscript = markdownFileBeside(session.uri);
        await vscode.workspace.fs.writeFile(
            manuscript,
            new TextEncoder().encode(
                Exporter.toMarkdown(session.document.cells),
            ),
        );
        void vscode.window.showInformationMessage(
            `Exported ${vscode.workspace.asRelativePath(session.uri)} to ${vscode.workspace.asRelativePath(manuscript)}`,
        );
    }
}
