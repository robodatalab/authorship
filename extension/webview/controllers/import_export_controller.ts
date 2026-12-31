import * as Storydoc from "authordoc/storydoc";
import * as AuthordocMarkdownConverter from "../../vscode_runtime/authordoc_extensions/authordoc_markdown_converter";
import * as ConfirmationController from "../../components/confirmation_controller";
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
