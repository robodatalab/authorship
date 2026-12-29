import * as ui from "react-bootstrap";
import MarkdownEditor from "robodatalab-react/markdown";
import * as Cells from "authordoc/storydoc/cells/index";
import * as RenderedAnnotations from "../controllers/document/rendered_annotations";
import * as RenderedPlots from "../controllers/document/rendered_plot";
import type * as RenderedDocument from "../controllers/document/rendered_document";

const DETAILS_OF_EACH_KIND: Readonly<
    Record<string, (cell: RenderedDocument.RenderedCell) => React.ReactNode>
> = {
    [Cells.PLOT]: PlotDetails,
    [Cells.CHARACTER]: CharacterDetails,
    [Cells.PLACE]: PlaceDetails,
    [Cells.SALIENT_CONCEPT]: SalientConceptDetails,
};

export function CellRenderer(cell: RenderedDocument.RenderedCell) {
    const { title } = cell;
    const Details = DETAILS_OF_EACH_KIND[cell.kind] ?? TextDetails;
    return (
        <ui.Card key={cell.uniqueId} data-owner={"cellid-" + cell.uniqueId}>
            <ui.Card.Header as={ui.Stack} direction="horizontal" gap={2}>
                <strong className="me-auto">{title}</strong>
                <ui.Form.Check
                    type="switch"
                    label="Fold"
                    aria-label={`Fold ${title}`}
                    checked={cell.isFolded}
                />
                <ui.ButtonGroup size="sm">
                    <ui.Button
                        aria-label={`Move ${title} up`}
                        onClick={cell.moveUp}
                    >
                        ↑
                    </ui.Button>
                    <ui.Button
                        aria-label={`Move ${title} down`}
                        onClick={cell.moveDown}
                    >
                        ↓
                    </ui.Button>
                    <ui.Button
                        aria-label={`Delete ${title}`}
                        onClick={cell.delete}
                    >
                        Delete
                    </ui.Button>
                    {cell.startsSection && (
                        <ui.Button
                            aria-label={`Delete ${title} and everything under it`}
                            onClick={cell.deleteWithCellsUnderIt}
                        >
                            Delete section
                        </ui.Button>
                    )}
                    {cell.canBeWritten && (
                        <ui.Button onClick={cell.write}>Write</ui.Button>
                    )}
                    {cell.hasSuggestion && (
                        <ui.Button
                            aria-label="Accept the suggestion"
                            onClick={cell.acceptSuggestion}
                        >
                            Accept
                        </ui.Button>
                    )}
                    {cell.hasSuggestion && (
                        <ui.Button
                            aria-label="Reject the suggestion"
                            onClick={cell.rejectSuggestion}
                        >
                            Reject
                        </ui.Button>
                    )}
                </ui.ButtonGroup>
            </ui.Card.Header>
            {!cell.isFolded && (
                <ui.Card.Body>
                    {cell.fields.map(FieldRenderer)}
                    {Details(cell)}
                </ui.Card.Body>
            )}
        </ui.Card>
    );
}

function FieldRenderer(field: RenderedDocument.RenderedField) {
    return (
        <ui.InputGroup key={field.name}>
            <ui.InputGroup.Text>{field.name}</ui.InputGroup.Text>
            <ui.Form.Control
                aria-label={field.label}
                data-owner={"property-" + field.name}
                value={field.value}
            />
        </ui.InputGroup>
    );
}

function TextDetails(cell: RenderedDocument.RenderedCell) {
    return (
        <div data-owner="markdown">
            <MarkdownEditor
                markdown={cell.markdown}
                onTextSelected={cell.selectText}
            />
        </div>
    );
}

function CharacterDetails(cell: RenderedDocument.RenderedCell) {
    const character = new RenderedAnnotations.RenderedCharacter(
        cell.document,
        cell.uniqueId,
    );
    return (
        <>
            {TextDetails(cell)}
            <ui.ToggleButtonGroup type="checkbox" value={character.conceptIds}>
                {togglesOf(
                    cell.document.cells,
                    Cells.SALIENT_CONCEPT,
                    character.title,
                )}
            </ui.ToggleButtonGroup>
        </>
    );
}

function PlaceDetails(cell: RenderedDocument.RenderedCell) {
    const place = new RenderedAnnotations.RenderedPlace(
        cell.document,
        cell.uniqueId,
    );
    return (
        <>
            {TextDetails(cell)}
            <ui.Form.Select
                aria-label={`${place.title} is in`}
                value={place.parentId}
            >
                <option value="">Not in another place</option>
                {optionsOf(cell.document.cells, Cells.PLACE)}
            </ui.Form.Select>
        </>
    );
}

function SalientConceptDetails(cell: RenderedDocument.RenderedCell) {
    const concept = new RenderedAnnotations.RenderedSalientConcept(
        cell.document,
        cell.uniqueId,
    );
    return (
        <>
            {TextDetails(cell)}
            <ui.ListGroup>{concept.passages.map(PassageRenderer)}</ui.ListGroup>
            <ui.Button
                aria-label={`Add the selected text to ${concept.title}`}
                onClick={concept.addSelectedText}
            >
                Add the selected text
            </ui.Button>
        </>
    );
}

function PassageRenderer(passage: RenderedAnnotations.RenderedPassage) {
    return (
        <ui.ListGroup.Item key={passage.id}>
            {passage.words}
            <ui.CloseButton
                aria-label={`Remove ${passage.words}`}
                onClick={passage.remove}
            />
        </ui.ListGroup.Item>
    );
}

function PlotDetails(cell: RenderedDocument.RenderedCell) {
    const plot = new RenderedPlots.RenderedPlot(cell.document, cell.uniqueId);
    return (
        <>
            <MarkdownEditor markdown={plot.overview} />
            <ui.ToggleButtonGroup type="checkbox" value={plot.conceptIds}>
                {togglesOf(
                    cell.document.cells,
                    Cells.SALIENT_CONCEPT,
                    plot.title,
                )}
            </ui.ToggleButtonGroup>
            <ui.ToggleButtonGroup type="checkbox" value={plot.characterIds}>
                {togglesOf(cell.document.cells, Cells.CHARACTER, plot.title)}
            </ui.ToggleButtonGroup>
            {plot.events.map(PlotEventRenderer)}
            <ui.Button
                aria-label={`Add an event to ${plot.title}`}
                onClick={plot.addEvent}
            >
                Add an event
            </ui.Button>
            <ui.ListGroup>
                {plot.connections.map(PlotConnectionRenderer)}
            </ui.ListGroup>
        </>
    );
}

function PlotEventRenderer(event: RenderedPlots.RenderedPlotEvent) {
    const { cells } = event.plot.document;
    return (
        <ui.Card key={event.id}>
            <ui.Card.Header as={ui.Stack} direction="horizontal" gap={2}>
                <span className="me-auto">{event.name}</span>
                <ui.ButtonGroup size="sm">
                    <ui.Button
                        aria-label={`Move ${event.name} up`}
                        onClick={event.moveUp}
                    >
                        ↑
                    </ui.Button>
                    <ui.Button
                        aria-label={`Delete ${event.name}`}
                        onClick={event.delete}
                    >
                        Delete
                    </ui.Button>
                    <ui.Button
                        aria-label={`Use the selected text for ${event.name}`}
                        onClick={event.useSelectedText}
                    >
                        Use the selected text
                    </ui.Button>
                    <ui.Button
                        aria-label={`Remove the text of ${event.name}`}
                        onClick={event.removeText}
                    >
                        Remove the text
                    </ui.Button>
                </ui.ButtonGroup>
            </ui.Card.Header>
            <ui.Card.Body>
                <blockquote>{event.words}</blockquote>
                <MarkdownEditor markdown={event.summary} />
                <ui.Form.Control
                    aria-label={`Time of ${event.name}`}
                    placeholder="Time"
                    value={event.timestamp}
                />
                <ui.Form.Select
                    aria-label={`Place of ${event.name}`}
                    value={event.placeId}
                >
                    <option value="">No place</option>
                    {optionsOf(cells, Cells.PLACE)}
                </ui.Form.Select>
                <ui.ToggleButtonGroup
                    type="checkbox"
                    value={event.characterIds}
                >
                    {togglesOf(cells, Cells.CHARACTER, event.name)}
                </ui.ToggleButtonGroup>
                <ui.Form.Select
                    aria-label={`Connect ${event.name} to`}
                    value={event.idOfEventToConnect}
                >
                    <option value="">Leads to</option>
                    {event.eventsToConnect.map(EventOption)}
                </ui.Form.Select>
            </ui.Card.Body>
        </ui.Card>
    );
}

function EventOption(event: RenderedPlots.RenderedPlotEvent) {
    return (
        <option key={event.id} value={event.id}>
            {event.name}
        </option>
    );
}

function PlotConnectionRenderer(
    connection: RenderedPlots.RenderedPlotConnection,
) {
    return (
        <ui.ListGroup.Item key={connection.id}>
            {connection.from} → {connection.to}
            <ui.CloseButton
                aria-label={`Disconnect ${connection.from} from ${connection.to}`}
                onClick={connection.remove}
            />
        </ui.ListGroup.Item>
    );
}

function togglesOf(
    cells: RenderedDocument.RenderedCell[],
    kind: string,
    owner: string,
) {
    const toggles: React.JSX.Element[] = [];
    for (const { uniqueId, title, kind: cellKind } of cells) {
        if (cellKind === kind) {
            const id = `${owner}-${uniqueId}`;
            toggles.push(
                <ui.ToggleButton
                    variant="outline-primary"
                    size="sm"
                    key={uniqueId}
                    id={id}
                    value={uniqueId}
                    aria-label={`${owner}: ${title}`}
                >
                    {title}
                </ui.ToggleButton>,
            );
        }
    }
    return toggles;
}

function optionsOf(cells: RenderedDocument.RenderedCell[], kind: string) {
    const options: React.JSX.Element[] = [];
    for (const { uniqueId, title, kind: cellKind } of cells) {
        if (cellKind === kind) {
            options.push(
                <option key={uniqueId} value={uniqueId}>
                    {title}
                </option>,
            );
        }
    }
    return options;
}
