import * as React from "react";
import * as ui from "react-bootstrap";
import * as FunctionCalls from "../../messaging/function_calls";
import type * as AuthorFileSession from "../../vscode_runtime/author_file_session";
import type * as RenderedDocument from "../controllers/document/rendered_document";
import * as ImportExportController from "../controllers/import_export_controller";
import * as StyleController from "../controllers/style_controller";

interface AuthorEditorMenuProps {
    document: RenderedDocument.RenderedDocument;
}

export class AuthorEditorMenu extends React.Component<AuthorEditorMenuProps> {
    private session!: AuthorFileSession.AuthorFileSession;

    async componentDidMount(): Promise<void> {
        this.session =
            await FunctionCalls.ref<AuthorFileSession.AuthorFileSession>(
                document.body.dataset.documentUri!,
            );
    }

    render() {
        const { document } = this.props;
        const importExport =
            ImportExportController.ImportExportController.getInstance();
        const style = StyleController.StyleController.getInstance();
        return (
            <>
                <ui.Button
                    size="sm"
                    onClick={() => FunctionCalls.call(this.session.openAsText)}
                >
                    View source
                </ui.Button>
                <ui.Button
                    size="sm"
                    onClick={() =>
                        FunctionCalls.call(this.session.exportMarkdown)
                    }
                >
                    Export Markdown
                </ui.Button>
                <ui.Button
                    size="sm"
                    onClick={() => importExport.exportEpub(document)}
                >
                    Export EPUB
                </ui.Button>
                <ui.Button
                    size="sm"
                    onClick={() => importExport.importMarkdown(document)}
                >
                    Import Markdown
                </ui.Button>
                <ui.Button
                    size="sm"
                    onClick={() => importExport.divideIntoParts(document)}
                >
                    Divide into parts
                </ui.Button>
                <ui.Button size="sm" onClick={() => style.fixStyle(document)}>
                    Fix style
                </ui.Button>
            </>
        );
    }
}
