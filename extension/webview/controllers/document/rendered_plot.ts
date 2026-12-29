import * as Cells from "authordoc/storydoc/cells/index";
import type * as RenderedDocument from "./rendered_document";

export class RenderedPlot {
    constructor(
        readonly document: RenderedDocument.RenderedDocument,
        private readonly cellId: string,
    ) {}

    get cell(): Cells.PlotCell {
        return this.document.story.cellWithId(this.cellId) as Cells.PlotCell;
    }

    get title(): string {
        return this.cell.title;
    }

    get overview(): string {
        return this.cell.overview;
    }

    set overview(overview: string) {
        this.cell.setOverview(overview);
        this.document.sendChange();
    }

    get conceptIds(): string[] {
        return [...this.cell.conceptIds];
    }

    set conceptIds(conceptIds: string[]) {
        const concepts = this.document.cellsWithIds(
            conceptIds,
            Cells.SalientConceptCell,
        );
        this.cell.setConcepts(concepts);
        this.document.sendChange();
    }

    get characterIds(): string[] {
        return [...this.cell.characterIds];
    }

    set characterIds(characterIds: string[]) {
        const characters = this.document.cellsWithIds(
            characterIds,
            Cells.CharacterCell,
        );
        this.cell.setCharacters(characters);
        this.document.sendChange();
    }

    get events(): RenderedPlotEvent[] {
        const events: RenderedPlotEvent[] = [];
        for (const node of this.cell.nodes) {
            const event = new RenderedPlotEvent(this, node.nodeId);
            events.push(event);
        }
        return events;
    }

    get connections(): RenderedPlotConnection[] {
        const connections: RenderedPlotConnection[] = [];
        for (const edge of this.cell.edges) {
            const connection = new RenderedPlotConnection(this, edge);
            connections.push(connection);
        }
        return connections;
    }

    addEvent(): void {
        const nodeId = crypto.randomUUID();
        const node = new Cells.PlotNode(nodeId, this.document.wordsSelected);
        this.cell.setNodes([...this.cell.nodes, node]);
        this.document.sendChange();
    }

    nameOfEvent(eventId: string): string {
        const node = this.cell.getNodeById(eventId);
        const position = this.cell.nodes.indexOf(node);
        return `event ${position + 1}`;
    }
}

export class RenderedPlotEvent {
    readonly name: string;

    constructor(
        readonly plot: RenderedPlot,
        readonly id: string,
    ) {
        this.name = plot.nameOfEvent(id);
    }

    get words(): string {
        const { storyWords } = this.plot.document;
        const wordRange = this.node.storyWordRange;
        return wordRange === null ? "" : storyWords.text(wordRange);
    }

    get summary(): string {
        return this.plot.document.textAsTyped(this.id, this.node.summary);
    }

    set summary(summary: string) {
        this.plot.document.keepTyped(this.id, summary);
        this.node.setSummary(summary);
        this.plot.document.sendChange();
    }

    get timestamp(): string {
        return this.node.timestamp;
    }

    set timestamp(timestamp: string) {
        this.node.setTimestamp(timestamp);
        this.plot.document.sendChange();
    }

    get placeId(): string {
        return this.node.placeId;
    }

    set placeId(placeId: string) {
        const [place] = this.plot.document.cellsWithIds(
            [placeId],
            Cells.PlaceCell,
        );
        this.node.setPlace(place ?? null);
        this.plot.document.sendChange();
    }

    get characterIds(): string[] {
        return [...this.node.characterIds];
    }

    set characterIds(characterIds: string[]) {
        const characters = this.plot.document.cellsWithIds(
            characterIds,
            Cells.CharacterCell,
        );
        this.node.setCharacters(characters);
        this.plot.document.sendChange();
    }

    get idOfEventToConnect(): string {
        return "";
    }

    set idOfEventToConnect(eventId: string) {
        const { cell } = this.plot;
        const edgeId = crypto.randomUUID();
        const edge = new Cells.PlotEdge(edgeId, this.id, eventId);
        cell.setEdges([...cell.edges, edge]);
        this.plot.document.sendChange();
    }

    get eventsToConnect(): RenderedPlotEvent[] {
        const idsLeftOut = new Set([this.id]);
        for (const edge of this.plot.cell.outboundEdges(this.node)) {
            idsLeftOut.add(edge.toNodeId);
        }
        const events: RenderedPlotEvent[] = [];
        for (const event of this.plot.events) {
            if (!idsLeftOut.has(event.id)) {
                events.push(event);
            }
        }
        return events;
    }

    useSelectedText(): void {
        this.node.setStoryWordRange(this.plot.document.wordsSelected);
        this.plot.document.sendChange();
    }

    removeText(): void {
        this.node.setStoryWordRange(null);
        this.plot.document.sendChange();
    }

    moveUp(): void {
        const { cell, document } = this.plot;
        const position = cell.nodes.indexOf(this.node);
        const nodeAbove = cell.nodes[position - 1] ?? this.node;
        const reorderedPlot = cell.withNodeMovedTo(this.id, nodeAbove.nodeId);
        document.story.setCell(reorderedPlot);
        document.sendChange();
    }

    delete(): void {
        const { cell } = this.plot;
        const nodesKept = [...cell.nodes];
        const position = nodesKept.indexOf(this.node);
        nodesKept.splice(position, 1);
        const edgesKept: Cells.PlotEdge[] = [];
        for (const edge of cell.edges) {
            if (edge.fromNodeId !== this.id && edge.toNodeId !== this.id) {
                edgesKept.push(edge);
            }
        }
        cell.setNodes(nodesKept);
        cell.setEdges(edgesKept);
        this.plot.document.sendChange();
    }

    private get node(): Cells.PlotNode {
        return this.plot.cell.getNodeById(this.id);
    }
}

export class RenderedPlotConnection {
    readonly id: string;
    readonly from: string;
    readonly to: string;

    constructor(
        private readonly plot: RenderedPlot,
        edge: Cells.PlotEdge,
    ) {
        this.id = edge.edgeId;
        this.from = plot.nameOfEvent(edge.fromNodeId);
        this.to = plot.nameOfEvent(edge.toNodeId);
    }

    remove(): void {
        const { cell, document } = this.plot;
        const edgesKept: Cells.PlotEdge[] = [];
        for (const edge of cell.edges) {
            if (edge.edgeId !== this.id) {
                edgesKept.push(edge);
            }
        }
        cell.setEdges(edgesKept);
        document.sendChange();
    }
}
