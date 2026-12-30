import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../../messaging/old_mechanism/command_serialization";
import type * as RuntimeCommand from "./runtime_command";
import * as BookLayoutReport from "./book_layout_report";
import * as ModelServer from "../settings/model_server";

function fileNameOf(file: vscode.Uri): string {
    return file.path.split("/").pop() ?? file.path;
}

function whatWentWrong(failure: unknown): string {
    return failure instanceof Error ? failure.message : String(failure);
}

@CommandSerialization.registerCommand
export class ExportEpubCommand implements RuntimeCommand.RuntimeCommand {
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        await this.bindTheBook(session, false);
    }

    private async bindTheBook(
        session: AuthorFileSession.AuthorFileSession,
        bindWhateverIsThere: boolean,
    ): Promise<void> {
        try {
            const report =
                await ModelServer.CONNECTION.fetch<BookLayoutReport.BookLayoutReport>(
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
        session: AuthorFileSession.AuthorFileSession,
        report: BookLayoutReport.BookLayoutReport,
    ): Promise<void> {
        const fileName = fileNameOf(session.uri);
        const { message, detail } = BookLayoutReport.askedBeforeBinding(
            fileName,
            report,
        );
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
        session.modifyDocument((story) => {
            const withMissingCells =
                BookLayoutReport.cellsWithMissingCellsAppended(
                    story.cells,
                    report.missing_cells,
                );
            story.setCells(withMissingCells);
            return story;
        });
        void vscode.window.showInformationMessage(
            BookLayoutReport.saidAfterLayingOut(fileName, report),
        );
    }
}
