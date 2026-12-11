import * as React from "react";
import * as ui from "react-bootstrap";
import * as Cells from "authordoc/storydoc/cells/index";
import { MarkdownEditor } from "../markdown/MarkdownEditor";
import * as Highlight from "../components/Highlight";
import type * as state from "../../vscode_runtime/webview_render_state";
import type * as TextReferencesSynchronizer from "../../vscode_runtime/representation_synchronizers/text_references_synchronizer";

interface AuthorEditorProps {
    document: state.RenderedDocument;
    highlights: TextReferencesSynchronizer.TextReference[];
}

const METADATA_KINDS = [
    Cells.PLOT,
    Cells.CHARACTER,
    Cells.PLACE,
    Cells.SALIENT_CONCEPT,
];

export class AuthorEditor extends React.Component<AuthorEditorProps> {
    render() {
        const { document, highlights } = this.props;
        return (
            <div>
                <ui.Stack>
                    <ui.ButtonToolbar>
                        <ui.Button />
                        <ui.Button />
                    </ui.ButtonToolbar>
                    <ui.Stack direction="horizontal">
                        <ui.Tabs>
                            <ui.Tab eventKey="graph" title="Graph">
                                <Graph></Graph>
                            </ui.Tab>
                            <ui.Tab eventKey="metadata" title="Metadata">
                                {document.cells
                                    .filter((cell) => isMetadataCell(cell))
                                    .map((cell) => (
                                        <CellRenderer cell={cell} />
                                    ))}
                            </ui.Tab>
                        </ui.Tabs>
                        <ui.Card>
                            <ui.Card.Header>Story</ui.Card.Header>
                            <ui.Card.Body>
                                {document.cells
                                    .filter((cell) => isContentCell(cell))
                                    .map((cell) => (
                                        <CellRenderer cell={cell} />
                                    ))}
                            </ui.Card.Body>
                        </ui.Card>
                    </ui.Stack>
                </ui.Stack>
                <div>
                    {highlights.map((highlight) => (
                        <Highlight.Highlight highlight={highlight} />
                    ))}
                </div>
            </div>
        );
    }
}

interface CellRendererProps {
    cell: state.RenderedCell;
}

function CellRenderer({ cell }: CellRendererProps) {
    return (
        <ui.Card data-owner={"cellid-" + cell.uniqueId}>
            <ui.Card.Header>{cell.markdown}</ui.Card.Header>
            <ui.Card.Body>
                <div data-owner="properties">
                    <KeyValueEditor keyValues={cell.properties} />
                </div>
                <div data-owner="markdown">
                    <MarkdownEditor markdown={cell.markdown} />
                </div>
            </ui.Card.Body>
        </ui.Card>
    );
}

interface KeyValueEditorProps {
    keyValues: Readonly<Record<string, string>>;
}

function KeyValueEditor({ keyValues }: KeyValueEditorProps) {
    const shownKeyValues = Object.entries(keyValues);
    return (
        <ui.ListGroup>
            {shownKeyValues.map(([key, value]) => (
                <ui.ListGroup.Item key={key}>
                    <ui.InputGroup>
                        <ui.InputGroup.Text>{key}</ui.InputGroup.Text>
                        <ui.Form.Control
                            value={value}
                            data-owner={"property-" + key}
                        />
                    </ui.InputGroup>
                </ui.ListGroup.Item>
            ))}
        </ui.ListGroup>
    );
}

function isMetadataCell(cell: state.RenderedCell) {
    const isMetadata = METADATA_KINDS.includes(cell.kind);
    return isMetadata;
}

function isContentCell(cell: state.RenderedCell) {
    return !isMetadataCell(cell);
}

// TODO: delete those styubs after replacing the callsites with react bootstrap
function Graph() {
    return <></>;
}
