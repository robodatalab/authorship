import * as vscode from "vscode";

import * as Diff from "authordoc/diff";
import * as PassagesSynchronizer from "authordoc/passages_synchronizer";
import * as Storydoc from "authordoc/storydoc";
import * as DocumentSession from "../document_session/document_session";

export type DocumentListener = DocumentSession.DocumentListener<
    Storydoc.Document,
    Diff.AuthorDocDiff
>;

export type DiffListener = DocumentSession.DiffListener<
    Storydoc.Document,
    Diff.AuthorDocDiff
>;

export type ContentManager = DocumentSession.ContentManager<
    Storydoc.Document,
    Diff.AuthorDocDiff
>;

export class AuthorFileSession extends DocumentSession.DocumentSession<
    Storydoc.Document,
    Diff.AuthorDocDiff
> {
    static fromText(uri: vscode.Uri, text: string): AuthorFileSession {
        const document = Storydoc.Document.deserialize(text, uri.fsPath);
        const session = new AuthorFileSession(uri, document);
        return session;
    }

    async openAsText(): Promise<void> {
        await vscode.commands.executeCommand(
            "vscode.openWith",
            this.uri,
            "default",
        );
    }

    protected makeConsistent(
        documentBefore: Storydoc.Document,
        modifiedDocument: Storydoc.Document,
    ): Storydoc.Document {
        const synchronizedDocument =
            PassagesSynchronizer.withSynchronizedPassages(
                documentBefore,
                modifiedDocument,
            );
        return synchronizedDocument;
    }

    protected createDiff(
        documentBefore: Storydoc.Document,
        documentAfter: Storydoc.Document,
    ): Diff.AuthorDocDiff {
        const diff = Diff.AuthorDocDiff.diff(documentBefore, documentAfter);
        return diff;
    }
}
