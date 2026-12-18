import type * as AsyncJobProgressTracker from "./async_jobs/async_job_progress_tracker";
import type * as TextReferencesSynchronizer from "./representation_synchronizers/text_references_synchronizer";
import * as Storydoc from "authordoc/storydoc";
import type * as Cell from "authordoc/storydoc/cell";
import * as Parser from "authordoc/storydoc/parser";

export interface RenderedCell {
    uniqueId: string;
    kind: string;
    markdown: string;
    title: string;
    properties: Readonly<Record<string, string>>;
}

export class RenderedDocument {
    readonly cells: RenderedCell[];

    constructor(private readonly storyDocument = new Storydoc.Document([])) {
        this.cells = storyDocument.cells.map((cell) => renderCell(cell));
    }

    modifyDocument(
        modification: (document: Storydoc.Document) => Storydoc.Document,
    ): RenderedDocument {
        const documentToModify = this.storyDocument.clone();
        const modifiedDocument = modification(documentToModify);
        const renderedDocument = new RenderedDocument(modifiedDocument);
        return renderedDocument;
    }
}

export class WebviewRenderState {
    readonly document = new RenderedDocument();
    readonly textReferences: Record<
        string,
        TextReferencesSynchronizer.TextReference[]
    > = {};
    readonly jobProgress: Record<string, AsyncJobProgressTracker.JobProgress> =
        {};
    readonly wordsInEverySection: Record<string, number> = {};
    readonly wordsInTheDocument: number = 0;

    with(changed: Partial<WebviewRenderState>): WebviewRenderState {
        const newState = Object.assign(new WebviewRenderState(), this, changed);
        return newState;
    }
}

function renderCell(cell: Cell.Cell): RenderedCell {
    const cellAsSuggested = cell.clone();
    cellAsSuggested.acceptSuggestion();
    const cellText = cellAsSuggested.serialize();
    const kind = Parser.deserializeKind(cellText);
    const markdown = Parser.deserializeSource(cellText);
    const properties = Parser.deserializeAttributes(cellText);
    const title = properties.title ?? "";
    return { uniqueId: cell.uniqueId, kind, markdown, title, properties };
}
