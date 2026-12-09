import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import type * as Storydoc from "authordoc/storydoc";

const LISTEN_BEFORE_REACT_RESETS_THE_TYPED_TEXT: AddEventListenerOptions = {
    capture: true,
};

export class CellTextChangeController {
    private page: HTMLElement | null = null;

    constructor(
        private readonly authorDocument: Storydoc.Document,
        private readonly onDocumentChanged: () => void,
    ) {}

    attach(page: HTMLElement): void {
        this.page = page;
        page.addEventListener(
            "input",
            this.changeTheCellText,
            LISTEN_BEFORE_REACT_RESETS_THE_TYPED_TEXT,
        );
    }

    detach(): void {
        if (this.page === null) {
            return;
        }
        this.page.removeEventListener(
            "input",
            this.changeTheCellText,
            LISTEN_BEFORE_REACT_RESETS_THE_TYPED_TEXT,
        );
        this.page = null;
    }

    private readonly changeTheCellText = (typed: Event): void => {
        const edit = typed.target;
        if (!(edit instanceof HTMLTextAreaElement)) {
            return;
        }
        const item = edit.closest("[itemscope]");
        if (item === null) {
            return;
        }
        const cellId = item.getAttribute("itemid");
        if (cellId === null) {
            return;
        }
        const cell = this.authorDocument.cellWithId(cellId);
        if (!(cell instanceof MarkdownCell.MarkdownCell)) {
            return;
        }
        cell.setMarkdownText(edit.value);
        this.authorDocument.setCell(cell);
        this.onDocumentChanged();
    };
}
