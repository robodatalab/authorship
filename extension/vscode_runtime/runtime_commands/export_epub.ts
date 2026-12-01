import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as vscode from "vscode";

import type * as RuntimeCommand from "./runtime_command";
import * as BookLayoutReport from "../publish/book_layout_report";
import * as Fetch from "../server/fetch";

function fileNameOf(file: vscode.Uri): string {
    return file.path.split("/").pop() ?? file.path;
}

function whatWentWrong(failure: unknown): string {
    return failure instanceof Error ? failure.message : String(failure);
}

export const EXPORT_EPUB = "exportEpub";

export class ExportEpubCommand implements RuntimeCommand.RuntimeCommand {
    static deserialize(): ExportEpubCommand {
        const command = new ExportEpubCommand();
        return command;
    }

    async invoke(session: AuthorFileEditorSession.AuthorFileEditorSession): Promise<void> {
        await this.bindTheBook(session, false);
    }

    private async bindTheBook(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
        bindWhateverIsThere: boolean,
    ): Promise<void> {
        try {
            const report = await Fetch.fetchFromServer<BookLayoutReport.BookLayoutReport>(
                "/export/epub",
                {
                    path: session.document.path,
                    text: session.document.text,
                    force: bindWhateverIsThere,
                },
            );
            if (report.path) {
                void vscode.window.showInformationMessage(
                    `Exported ${fileNameOf(vscode.Uri.file(report.path))}`,
                );
                return;
            }
            await this.askWhatToDoAboutIt(session, report);
        } catch (failure) {
            void vscode.window.showErrorMessage(
                `Export failed — is the model server running? (${whatWentWrong(failure)})`,
            );
        }
    }

    private async askWhatToDoAboutIt(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
        report: BookLayoutReport.BookLayoutReport,
    ): Promise<void> {
        const fileName = fileNameOf(session.uri);
        const { message, detail } = BookLayoutReport.askedBeforeBinding(fileName, report);
        const answer = await vscode.window.showWarningMessage(
            message,
            { modal: true, detail },
            "Fix",
            "Export Anyway",
        );
        if (answer === "Export Anyway") {
            await this.bindTheBook(session, true);
            return;
        }
        if (answer !== "Fix") {
            return;
        }
        const withMissingCells = BookLayoutReport.cellsWithMissingCellsAppended(session.document.cells, report.missing_cells);
        session.changeTheDocument((story) => {
            const storyWithMissingCells = story.withCells(withMissingCells);
            return storyWithMissingCells;
        });
        void vscode.window.showInformationMessage(
            BookLayoutReport.saidAfterLayingOut(fileName, report),
        );
    }
}
