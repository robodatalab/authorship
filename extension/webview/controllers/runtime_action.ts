import * as RenderedDocument from "./document/rendered_document";

/** Something only the runtime can do for the document, such as exporting it. */
export class RuntimeAction {
    constructor(
        readonly label: string,
        private readonly commandName: string,
    ) {}

    run(): void {
        RenderedDocument.runInTheRuntime(this.commandName, {});
    }
}

export const DOCUMENT_ACTIONS = [
    new RuntimeAction("Run all", "RunAllCommand"),
    new RuntimeAction("Check prose", "CheckProseCommand"),
    new RuntimeAction("Fix style", "FixStyleCommand"),
    new RuntimeAction("Import Markdown", "ImportMarkdownCommand"),
    new RuntimeAction("Export Markdown", "ExportMarkdownCommand"),
    new RuntimeAction("Export EPUB", "ExportEpubCommand"),
    new RuntimeAction("Divide into parts", "DivideIntoPartsCommand"),
    new RuntimeAction("View source", "OpenAsTextCommand"),
];
