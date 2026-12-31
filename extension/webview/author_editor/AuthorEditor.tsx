import * as React from "react";
import * as ui from "react-bootstrap";
import * as Cells from "authordoc/storydoc/cells/index";
import "./AuthorEditor.css";
import * as CellRenderers from "./CellRenderer";
import * as Highlight from "../components/Highlight";
import type * as RenderedFind from "../controllers/rendered_find";
import * as RenderedTextReference from "../controllers/rendered_text_reference";
import * as RenderedDocument from "../controllers/document/rendered_document";
import * as FunctionCalls from "../../messaging/function_calls";
import type * as AuthorFileSession from "../../vscode_runtime/author_file_session";
import type * as TextReference from "../../vscode_runtime/webview_commands/text_reference";

interface AuthorEditorProps {
    document: RenderedDocument.RenderedDocument;
    highlights: TextReference.TextReference[];
}

const METADATA_KINDS = [
    Cells.PLOT,
    Cells.CHARACTER,
    Cells.PLACE,
    Cells.SALIENT_CONCEPT,
];

const CELL_KINDS = Object.keys(RenderedDocument.FIELDS_OF_EACH_KIND);

export class AuthorEditor extends React.Component<AuthorEditorProps> {
    private session!: AuthorFileSession.AuthorFileSession;

    async componentDidMount(): Promise<void> {
        this.session =
            await FunctionCalls.ref<AuthorFileSession.AuthorFileSession>(
                document.body.dataset.documentUri!,
            );
    }

    render() {
        const { document, highlights } = this.props;
        const metadata: React.JSX.Element[] = [];
        const story: React.JSX.Element[] = [];
        for (const cell of document.cells) {
            const isMetadata = METADATA_KINDS.includes(cell.kind);
            const drawnCell = (
                <React.Fragment key={cell.uniqueId}>
                    {AddBeforeMenu(cell)}
                    {CellRenderers.CellRenderer(cell)}
                </React.Fragment>
            );
            (isMetadata ? metadata : story).push(drawnCell);
        }
        const corrections: React.JSX.Element[] = [];
        for (const highlight of highlights) {
            const reference = new RenderedTextReference.RenderedTextReference(
                document,
                highlight,
            );
            const correction = CorrectionRenderer(reference);
            corrections.push(correction);
        }
        const { matches } = document.find;
        return (
            <div>
                <ui.Container fluid>
                    <ui.Stack direction="horizontal" gap={2}>
                        <ui.Button
                            size="sm"
                            onClick={() =>
                                FunctionCalls.call(this.session.openAsText)
                            }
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
                        <ui.Form.Check
                            type="switch"
                            label="Fold everything"
                            aria-label="Fold everything"
                            checked={document.isFolded}
                        />
                        <ui.Badge>{document.words} words</ui.Badge>
                    </ui.Stack>
                    {FindBar(document.find, matches.length)}
                    <ui.Row>
                        <ui.Col>
                            <ui.Tabs defaultActiveKey="metadata">
                                <ui.Tab eventKey="graph" title="Graph">
                                    <Graph></Graph>
                                </ui.Tab>
                                <ui.Tab eventKey="metadata" title="Metadata">
                                    {metadata}
                                </ui.Tab>
                                <ui.Tab
                                    eventKey="corrections"
                                    title="Corrections"
                                >
                                    {corrections}
                                </ui.Tab>
                            </ui.Tabs>
                        </ui.Col>
                        <ui.Col>
                            <ui.Card>
                                <ui.Card.Header>Story</ui.Card.Header>
                                <ui.Card.Body>
                                    {story}
                                    <ui.Form.Select
                                        aria-label="Add at the end"
                                        value={document.kindAddedAtTheEnd}
                                    >
                                        <option value="">Add at the end</option>
                                        {CELL_KINDS.map(AddMenuItem)}
                                    </ui.Form.Select>
                                </ui.Card.Body>
                            </ui.Card>
                        </ui.Col>
                    </ui.Row>
                </ui.Container>
                <div>{[...highlights, ...matches].map(HighlightRenderer)}</div>
            </div>
        );
    }
}

function AddBeforeMenu(cell: RenderedDocument.RenderedCell) {
    return (
        <ui.Form.Select
            size="sm"
            className="w-auto ms-auto"
            aria-label={`Add before ${cell.title}`}
            value={cell.kindAddedBefore}
        >
            <option value="">Add before</option>
            {CELL_KINDS.map(AddMenuItem)}
        </ui.Form.Select>
    );
}

function AddMenuItem(cellKind: string) {
    return (
        <option key={cellKind} value={cellKind}>
            {cellKind}
        </option>
    );
}

function FindBar(find: RenderedFind.RenderedFind, found: number) {
    return (
        <ui.InputGroup size="sm">
            <ui.Form.Control
                aria-label="Find"
                placeholder="Find"
                value={find.text}
            />
            <ui.InputGroup.Text>{found} found</ui.InputGroup.Text>
            <ui.Form.Check
                inline
                label="Match case"
                aria-label="Match case"
                checked={find.matchCase}
            />
            <ui.Form.Check
                inline
                label="Whole word"
                aria-label="Whole word"
                checked={find.wholeWord}
            />
            <ui.Form.Check
                inline
                label="Regular expression"
                aria-label="Regular expression"
                checked={find.regex}
            />
            <ui.Form.Control
                aria-label="Replace with"
                placeholder="Replace with"
                value={find.replacement}
            />
            <ui.Button aria-label="Replace all" onClick={find.replaceAll}>
                Replace all
            </ui.Button>
        </ui.InputGroup>
    );
}

function CorrectionRenderer(
    reference: RenderedTextReference.RenderedTextReference,
) {
    return (
        <ui.Alert key={reference.id} variant="warning">
            <strong>{reference.words}</strong> {reference.description}
            {reference.correctVersion !== "" && (
                <ui.Button
                    size="sm"
                    aria-label={`Fix ${reference.words}`}
                    onClick={reference.fix}
                >
                    {reference.correctVersion}
                </ui.Button>
            )}
        </ui.Alert>
    );
}

function HighlightRenderer(highlight: TextReference.TextReference) {
    const { cellId, startCharacterOffsetInCell } = highlight;
    return (
        <Highlight.Highlight
            key={`${cellId}-${startCharacterOffsetInCell}`}
            highlight={highlight}
        />
    );
}

// TODO: delete those styubs after replacing the callsites with react bootstrap
function Graph() {
    return <></>;
}
