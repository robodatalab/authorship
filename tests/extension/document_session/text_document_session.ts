import * as DocumentSession from "../../../extension/document_session/document_session";

export class TextDocument {
    constructor(public text: string) {}

    clone(): TextDocument {
        return new TextDocument(this.text);
    }

    serialize(): string {
        return this.text;
    }
}

export class TextDiff {
    constructor(
        private readonly textBefore: string,
        private readonly textAfter: string,
    ) {}

    isEmpty(): boolean {
        return this.textBefore === this.textAfter;
    }

    apply(document: TextDocument): TextDocument {
        const changedText = document.text.replace(
            this.textBefore,
            this.textAfter,
        );
        return new TextDocument(changedText);
    }

    invert(): TextDiff {
        return new TextDiff(this.textAfter, this.textBefore);
    }
}

export class TextDocumentSession extends DocumentSession.DocumentSession<
    TextDocument,
    TextDiff
> {
    protected makeConsistent(
        _documentBefore: TextDocument,
        modifiedDocument: TextDocument,
    ): TextDocument {
        const trimmedText = modifiedDocument.text.trim();
        return new TextDocument(trimmedText);
    }

    protected createDiff(
        documentBefore: TextDocument,
        documentAfter: TextDocument,
    ): TextDiff {
        return new TextDiff(documentBefore.text, documentAfter.text);
    }
}
