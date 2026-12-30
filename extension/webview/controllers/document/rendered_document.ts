import * as Diff from "authordoc/diff";
import * as CellTextChanged from "authordoc/diff/changes/cell_text_changed";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import * as PassagesSynchronizer from "authordoc/passages_synchronizer";
import * as StorySections from "authordoc/story_sections";
import * as Storydoc from "authordoc/storydoc";
import type * as Cell from "authordoc/storydoc/cell";
import * as Cells from "authordoc/storydoc/cells/index";
import * as Parser from "authordoc/storydoc/parser";
import * as FunctionCalls from "../../../messaging/function_calls";
import * as CommandSerialization from "../../../messaging/old_mechanism/command_serialization";
import type * as SendRuntimeCommands from "../../../messaging/old_mechanism/send_runtime_commands";
import type * as AuthorFileSession from "../../../vscode_runtime/author_file_session";
import * as UpdateCells from "../../../vscode_runtime/webview_commands/update_cells";
import type * as WebviewCommandExecutor from "../../webview_command_executor";
import * as RenderedFind from "../rendered_find";

export const FIELDS_OF_EACH_KIND: Readonly<Record<string, string[]>> = {
    [Cells.MARKDOWN]: [],
    [Cells.CHAPTER]: ["title"],
    [Cells.PART]: ["title"],
    [Cells.DIVIDER]: [],
    [Cells.NOTE]: [],
    [Cells.IMAGE]: ["src", "full-page"],
    [Cells.PLOT]: ["title"],
    [Cells.CHARACTER]: ["title"],
    [Cells.PLACE]: ["title"],
    [Cells.SALIENT_CONCEPT]: ["title"],
    [Cells.TITLE_PAGE]: [
        "title",
        "subtitle",
        "author",
        "publisher",
        "date",
        "version",
        "isbn",
        "cover-designer",
        "language",
    ],
    [Cells.DISCLAIMER]: ["title"],
    [Cells.TABLE_OF_CONTENTS]: [],
    [Cells.BLURB]: [],
    [Cells.RECAP]: ["documents"],
    [Cells.ABOUT]: ["kdp", "website", "substack", "portrait"],
};

const COMMAND_WRITING_EACH_KIND: Readonly<Record<string, string>> = {
    [Cells.BLURB]: "WriteBlurbCommand",
    [Cells.RECAP]: "WriteStorySoFarCommand",
    [Cells.TABLE_OF_CONTENTS]: "WriteTableOfContentsCommand",
};

let commandExecutor: WebviewCommandExecutor.WebviewCommandExecutor | null =
    null;
let sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode | null =
    null;

export function connect(
    executor: WebviewCommandExecutor.WebviewCommandExecutor,
    sendMessages: SendRuntimeCommands.SendMessagesToVscode,
): void {
    commandExecutor = executor;
    sendMessagesToVscode = sendMessages;
}

export function runInTheRuntime(
    commandName: string,
    fields: Record<string, unknown>,
): void {
    const message = CommandSerialization.serializeCommandNamed(
        commandName,
        fields,
    );
    sendMessagesToVscode!(message);
}

function redraw(): void {
    const noChange = new Diff.AuthorDocDiff([]);
    const command = new UpdateCells.UpdateCellsWebviewCommand(noChange);
    const message = CommandSerialization.serializeCommand(command);
    const messageEvent = new MessageEvent("message", { data: message });
    commandExecutor!.executeMessageReceivedFromVscodeRuntime(messageEvent);
}

/**
 * The story as the page shows it. Controllers change `story` and call
 * `sendChange`, which draws the page again and tells the runtime.
 */
export class RenderedDocument {
    story: Storydoc.Document;
    storyWords: StoryWordsIterator.StoryWordsIterator;
    wordsSelected: Cells.StoryWordRange | null = null;
    readonly find = new RenderedFind.RenderedFind(this);
    private readonly typedTexts = new Map<string, string>();
    private readonly unconfirmedEdits: Diff.AuthorDocDiff[] = [];
    private storyBefore: Storydoc.Document;

    constructor(private storyInTheRuntime = new Storydoc.Document([])) {
        this.storyBefore = storyInTheRuntime;
        this.story = storyInTheRuntime.clone();
        this.storyWords = new StoryWordsIterator.StoryWordsIterator(this.story);
    }

    get cells(): RenderedCell[] {
        const cells: RenderedCell[] = [];
        for (const { uniqueId } of this.story.cells) {
            const cell = new RenderedCell(this, uniqueId);
            cells.push(cell);
        }
        return cells;
    }

    get words(): number {
        const words = [...this.storyWords];
        return words.length;
    }

    get isFolded(): boolean {
        for (const cell of this.story.cells) {
            if (!cell.getFolded()) {
                return false;
            }
        }
        return true;
    }

    set isFolded(isFolded: boolean) {
        for (const cell of this.story.cells) {
            cell.setFolded(isFolded);
        }
        this.sendChange();
    }

    get kindAddedAtTheEnd(): string {
        return "";
    }

    set kindAddedAtTheEnd(kind: string) {
        this.addCell(kind, null);
    }

    modifyDocument(
        modification: (document: Storydoc.Document) => Storydoc.Document,
    ): RenderedDocument {
        const documentToModify = this.storyInTheRuntime.clone();
        const modifiedDocument = modification(documentToModify);
        if (this.isOldestEditConfirmedBy(modifiedDocument)) {
            this.unconfirmedEdits.shift();
        }
        this.storyInTheRuntime = modifiedDocument;
        this.storyBefore = modifiedDocument;
        for (const edit of this.unconfirmedEdits) {
            this.storyBefore = edit.apply(this.storyBefore);
        }
        this.story = this.storyBefore.clone();
        this.storyWords = new StoryWordsIterator.StoryWordsIterator(this.story);
        return this;
    }

    async sendChange(): Promise<void> {
        const consistentStory = PassagesSynchronizer.withSynchronizedPassages(
            this.storyBefore,
            this.story,
        );
        const edit = Diff.AuthorDocDiff.diff(this.storyBefore, consistentStory);
        if (edit.isEmpty()) {
            redraw();
            return;
        }
        this.unconfirmedEdits.push(edit);
        redraw();
        const documentUri = document.body.dataset.documentUri!;
        const session =
            await FunctionCalls.ref<AuthorFileSession.AuthorFileSession>(
                documentUri,
            );
        await FunctionCalls.call(session.applyDiffFromWebview, edit);
    }

    replaceCells(cells: readonly Cell.Cell[]): void {
        this.story.setCells(cells);
        this.sendChange();
    }

    addCell(kind: string, beforeCellId: string | null): void {
        const cellId = crypto.randomUUID();
        const cellText = Parser.serializeCell(kind, cellId, {}, false, "");
        const [cell] = Storydoc.Document.deserialize(cellText).cells;
        const cells = [...this.story.cells];
        const cellAfter = this.story.cellWithId(beforeCellId ?? "");
        const position = cellAfter ? cells.indexOf(cellAfter) : cells.length;
        cells.splice(position, 0, cell);
        this.replaceCells(cells);
    }

    textOf(cellId: string): string {
        const cell = this.story.cellWithId(cellId)!;
        const cellText = cell.serialize();
        return Parser.deserializeSource(cellText);
    }

    setText(cellId: string, text: string): void {
        const textBefore = this.textOf(cellId);
        const change = CellTextChanged.CellTextChanged.fromTexts(
            cellId,
            textBefore,
            text,
        );
        const changedStory = change.apply(this.story);
        this.story.setCells(changedStory.cells);
    }

    selectText(cellId: string, from: number, to: number): void {
        this.wordsSelected = this.storyWords.rangeBetween(cellId, from, to);
    }

    cellsWithIds<StoryCell extends Cell.Cell>(
        cellIds: string[],
        cellType: abstract new (...args: never[]) => StoryCell,
    ): StoryCell[] {
        const cells: StoryCell[] = [];
        for (const cellId of cellIds) {
            const cell = this.story.cellWithId(cellId);
            if (cell instanceof cellType) {
                cells.push(cell);
            }
        }
        return cells;
    }

    keepTyped(id: string, text: string): void {
        this.typedTexts.set(id, text);
    }

    /** The document drops spaces around a text, which the author may have only just typed. */
    textAsTyped(id: string, text: string): string {
        const typedText = this.typedTexts.get(id) ?? text;
        const isTheSameText = typedText.trim() === text.trim();
        return isTheSameText ? typedText : text;
    }

    private isOldestEditConfirmedBy(document: Storydoc.Document): boolean {
        const [oldestEdit] = this.unconfirmedEdits;
        if (oldestEdit === undefined) {
            return false;
        }
        const expectedDocument = oldestEdit.apply(this.storyInTheRuntime);
        return expectedDocument.serialize() === document.serialize();
    }
}

export class RenderedCell {
    readonly kind: string;
    private readonly properties: Readonly<Record<string, string>>;
    private readonly text: string;

    constructor(
        readonly document: RenderedDocument,
        readonly uniqueId: string,
    ) {
        const cellText = this.cell.serialize();
        this.kind = Parser.deserializeKind(cellText);
        this.properties = Parser.deserializeAttributes(cellText);
        this.text = Parser.deserializeSource(cellText);
    }

    get title(): string {
        return this.properties.title ?? this.kind;
    }

    get fields(): RenderedField[] {
        const names = FIELDS_OF_EACH_KIND[this.kind] ?? [];
        const fields: RenderedField[] = [];
        for (const name of names) {
            const text = this.properties[name] ?? "";
            const field = new RenderedField(this, name, text);
            fields.push(field);
        }
        return fields;
    }

    get markdown(): string {
        return this.document.textAsTyped(this.uniqueId, this.text);
    }

    set markdown(markdown: string) {
        this.document.keepTyped(this.uniqueId, markdown);
        this.document.setText(this.uniqueId, markdown);
        this.document.sendChange();
    }

    get isFolded(): boolean {
        return this.cell.getFolded();
    }

    set isFolded(isFolded: boolean) {
        this.cell.setFolded(isFolded);
        this.document.sendChange();
    }

    get hasSuggestion(): boolean {
        return this.cell.hasSuggestion();
    }

    get startsSection(): boolean {
        return StorySections.isSectionStart(this.kind);
    }

    get canBeWritten(): boolean {
        return this.kind in COMMAND_WRITING_EACH_KIND;
    }

    get kindAddedBefore(): string {
        return "";
    }

    set kindAddedBefore(kind: string) {
        this.document.addCell(kind, this.uniqueId);
    }

    selectText(from: number, to: number): void {
        this.document.selectText(this.uniqueId, from, to);
    }

    acceptSuggestion(): void {
        this.cell.acceptSuggestion();
        this.document.sendChange();
    }

    rejectSuggestion(): void {
        this.cell.rejectSuggestion();
        this.document.sendChange();
    }

    moveUp(): void {
        const { story } = this.document;
        const movedStory = StorySections.moveSectionUp(story, this.uniqueId);
        this.document.replaceCells(movedStory.cells);
    }

    moveDown(): void {
        const { story } = this.document;
        const movedStory = StorySections.moveSectionDown(story, this.uniqueId);
        this.document.replaceCells(movedStory.cells);
    }

    delete(): void {
        const cells = [...this.document.story.cells];
        const position = cells.indexOf(this.cell);
        cells.splice(position, 1);
        this.document.replaceCells(cells);
    }

    deleteWithCellsUnderIt(): void {
        const { story } = this.document;
        const storyLeft = StorySections.removeSection(story, this.uniqueId);
        this.document.replaceCells(storyLeft.cells);
    }

    write(): void {
        const commandName = COMMAND_WRITING_EACH_KIND[this.kind];
        runInTheRuntime(commandName, { cellId: this.uniqueId });
    }

    private get cell(): Cell.Cell {
        return this.document.story.cellWithId(this.uniqueId)!;
    }
}

export class RenderedField {
    readonly label: string;

    constructor(
        private readonly cell: RenderedCell,
        readonly name: string,
        private readonly text: string,
    ) {
        this.label = `${name} of ${cell.title}`;
    }

    get value(): string {
        return this.text;
    }

    set value(value: string) {
        const { document, uniqueId, kind } = this.cell;
        const cell = document.story.cellWithId(uniqueId)!;
        const cellText = cell.serialize();
        const attributes = Parser.deserializeAttributes(cellText);
        const source = Parser.deserializeSource(cellText);
        const changedCellText = Parser.serializeCell(
            kind,
            uniqueId,
            { ...attributes, [this.name]: value },
            cell.getFolded(),
            source,
        );
        const changedDocument = Storydoc.Document.deserialize(changedCellText);
        const [changedCell] = changedDocument.cells;
        document.story.setCell(changedCell);
        document.sendChange();
    }
}
