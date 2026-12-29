import type * as TextReference from "../../vscode_runtime/webview_commands/text_reference";
import type * as RenderedDocument from "./document/rendered_document";

export class RenderedTextReference {
    readonly id: string;
    readonly words: string;
    readonly description: string;
    readonly correctVersion: string;

    constructor(
        private readonly document: RenderedDocument.RenderedDocument,
        private readonly reference: TextReference.TextReference,
    ) {
        const { cellId, startCharacterOffsetInCell, payload } = reference;
        this.id = `${cellId}-${startCharacterOffsetInCell}`;
        this.words = reference.wordsInTheCell;
        this.description = payload?.description ?? "";
        this.correctVersion = String(
            payload?.command?.message.correctVersion ?? "",
        );
    }

    fix(): void {
        const { cellId, startCharacterOffsetInCell, endCharacterOffsetInCell } =
            this.reference;
        const text = this.document.textOf(cellId);
        const textBefore = text.slice(0, startCharacterOffsetInCell);
        const textAfter = text.slice(endCharacterOffsetInCell);
        const correctText = textBefore + this.correctVersion + textAfter;
        this.document.setText(cellId, correctText);
        this.document.sendChange();
    }
}
