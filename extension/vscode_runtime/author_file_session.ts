import * as vscode from "vscode";

import * as Diff from "authordoc/diff";
import * as PassagesSynchronizer from "authordoc/passages_synchronizer";
import * as Storydoc from "authordoc/storydoc";
import * as DocumentSession from "../document_session/document_session";
import * as AuthordocMarkdownConverter from "./authordoc_extensions/authordoc_markdown_converter";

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

function markdownFileBeside(authorFile: vscode.Uri): vscode.Uri {
    const pathWithoutExtension = authorFile.path.replace(/\.author$/i, "");
    return authorFile.with({ path: `${pathWithoutExtension}.md` });
}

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

    async exportMarkdown(): Promise<void> {
        const manuscript = markdownFileBeside(this.uri);
        const markdown = AuthordocMarkdownConverter.toMarkdown(
            this.document.cells,
        );
        const encoder = new TextEncoder();
        const content = encoder.encode(markdown);
        await vscode.workspace.fs.writeFile(manuscript, content);
        const authorPath = vscode.workspace.asRelativePath(this.uri);
        const manuscriptPath = vscode.workspace.asRelativePath(manuscript);
        void vscode.window.showInformationMessage(
            `Exported ${authorPath} to ${manuscriptPath}`,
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
