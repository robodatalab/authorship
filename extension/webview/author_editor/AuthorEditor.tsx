import * as React from "react";
import * as ui from "react-bootstrap";
import * as Cells from "authordoc/storydoc/cells/index";
import { MarkdownEditor } from "../markdown/MarkdownEditor";

interface RenderedCell {
    kind: string;
    markdown: string;
    title: string;
    properties: Readonly<Record<string, string>>;
}

interface AuthorEditorProps {
    cells: readonly RenderedCell[];
}

const METADATA_KINDS = [
    Cells.PLOT,
    Cells.CHARACTER,
    Cells.PLACE,
    Cells.SALIENT_CONCEPT,
];

export class AuthorEditor extends React.Component<AuthorEditorProps> {
    render() {
        const { cells } = this.props;
        return (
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
                            {cells
                                .filter((cell) => isMetadataCell(cell))
                                .map((cell) => (
                                    <CellRenderer cell={cell} />
                                ))}
                        </ui.Tab>
                    </ui.Tabs>
                    <ui.Card>
                        <ui.Card.Header>Story</ui.Card.Header>
                        <ui.Card.Body>
                            {cells
                                .filter((cell) => isContentCell(cell))
                                .map((cell) => (
                                    <CellRenderer cell={cell} />
                                ))}
                        </ui.Card.Body>
                    </ui.Card>
                </ui.Stack>
            </ui.Stack>
        );
    }
}

interface CellRendererProps {
    cell: RenderedCell;
}

function CellRenderer({ cell }: CellRendererProps) {
    return (
        <ui.Card>
            <ui.Card.Header>{cell.markdown}</ui.Card.Header>
            <ui.Card.Body>
                <KeyValueEditor keyValues={cell.properties} />
                <MarkdownEditor markdown={cell.markdown} />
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
                        <ui.Form.Control value={value} />
                    </ui.InputGroup>
                </ui.ListGroup.Item>
            ))}
        </ui.ListGroup>
    );
}

function isMetadataCell(cell: RenderedCell) {
    const isMetadata = METADATA_KINDS.includes(cell.kind);
    return isMetadata;
}

function isContentCell(cell: RenderedCell) {
    return !isMetadataCell(cell);
}

// TODO: delete those styubs after replacing the callsites with react bootstrap
function Graph() {
    return <></>;
}
