import * as vscode from "vscode";

import type * as Storydoc from "authordoc/storydoc";
import type * as BookLayoutReport from "../runtime_commands/book_layout_report";
import * as ModelServer from "../settings/model_server";

function fileNameOf(file: vscode.Uri): string {
    return file.path.split("/").pop() ?? file.path;
}

function whatWentWrong(failure: unknown): string {
    return failure instanceof Error ? failure.message : String(failure);
}

export async function exportEpub(
    documentUri: string,
    story: Storydoc.Document,
    bindWhateverIsThere: boolean,
): Promise<BookLayoutReport.BookLayoutReport | null> {
    const document = vscode.Uri.parse(documentUri);
    try {
        const report =
            await ModelServer.CONNECTION.fetch<BookLayoutReport.BookLayoutReport>(
                "/export/epub",
                {
                    path: document.fsPath,
                    text: story.text,
                    force: bindWhateverIsThere,
                },
            );
        if (report.path) {
            const epub = vscode.Uri.file(report.path);
            const epubName = fileNameOf(epub);
            void vscode.window.showInformationMessage(`Exported ${epubName}`);
        }
        return report;
    } catch (failure) {
        const reason = whatWentWrong(failure);
        void vscode.window.showErrorMessage(
            `Export failed — is the model server running? (${reason})`,
        );
        return null;
    }
}
