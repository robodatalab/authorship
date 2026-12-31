import * as Storydoc from "authordoc/storydoc";
import * as AuthordocMarkdownConverter from "../../vscode_runtime/authordoc_extensions/authordoc_markdown_converter";
import * as DivideManuscript from "../../vscode_runtime/authordoc_extensions/divide_manuscript";
import * as ConfirmationController from "../../components/confirmation_controller";
import * as ExportEpub from "../../vscode_runtime/authordoc_extensions/export_epub";
import * as BookLayoutReport from "../../vscode_runtime/runtime_commands/book_layout_report";
import * as FunctionCalls from "../../messaging/function_calls";
import type * as RenderedDocument from "./document/rendered_document";

const MARKDOWN_EXTENSIONS = ".md,.markdown,.mdown,.txt";

export class ImportExportController {
    private static readonly instance = new ImportExportController();

    static getInstance(): ImportExportController {
        return ImportExportController.instance;
    }

    importMarkdown(story: RenderedDocument.RenderedDocument): void {
        const filePicker = document.createElement("input");
        filePicker.type = "file";
        filePicker.accept = MARKDOWN_EXTENSIONS;
        filePicker.onchange = this.replaceStory.bind(this, story, filePicker);
        filePicker.click();
    }

    async exportEpub(story: RenderedDocument.RenderedDocument): Promise<void> {
        const documentUri = document.body.dataset.documentUri!;
        const report = await FunctionCalls.call(
            ExportEpub.exportEpub,
            documentUri,
            story.story,
            false,
        );
        if (report === null || report.path) {
            return;
        }
        const encodedFileName = documentUri.split("/").pop()!;
        const fileName = decodeURIComponent(encodedFileName);
        const { message, detail } = BookLayoutReport.askedBeforeBinding(
            fileName,
            report,
        );
        const confirmation =
            ConfirmationController.ConfirmationController.getInstance();
        const isConfirmed = await confirmation.ask(
            `${message} ${detail}`,
            "Export Anyway",
        );
        if (!isConfirmed) {
            return;
        }
        await FunctionCalls.call(
            ExportEpub.exportEpub,
            documentUri,
            story.story,
            true,
        );
    }

    async divideIntoParts(
        story: RenderedDocument.RenderedDocument,
    ): Promise<void> {
        const documentUri = document.body.dataset.documentUri!;
        await FunctionCalls.call(
            DivideManuscript.divideManuscript,
            documentUri,
            story.story,
        );
    }

    private async replaceStory(
        story: RenderedDocument.RenderedDocument,
        filePicker: HTMLInputElement,
    ): Promise<void> {
        const [markdownFile] = filePicker.files!;
        const confirmation =
            ConfirmationController.ConfirmationController.getInstance();
        const isConfirmed = await confirmation.ask(
            `Replace everything in this story with ${markdownFile.name}?`,
            "Replace",
        );
        if (!isConfirmed) {
            return;
        }
        const markdown = await markdownFile.text();
        const importedText = AuthordocMarkdownConverter.fromMarkdown(markdown);
        const importedStory = Storydoc.Document.deserialize(importedText);
        story.replaceCells(importedStory.cells);
    }
}
