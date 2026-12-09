import * as CellRegistry from "authordoc/storydoc/cell_registry";
import * as Parser from "authordoc/storydoc/parser";
import type * as Storydoc from "authordoc/storydoc";

const LISTEN_BEFORE_REACT_RESETS_THE_TYPED_VALUE: AddEventListenerOptions = {
    capture: true,
};

export class CellPropertyChangeController {
    private page: HTMLElement | null = null;

    constructor(
        private readonly authorDocument: Storydoc.Document,
        private readonly onDocumentChanged: () => void,
    ) {}

    attach(page: HTMLElement): void {
        this.page = page;
        page.addEventListener(
            "input",
            this.changeTheCellProperty,
            LISTEN_BEFORE_REACT_RESETS_THE_TYPED_VALUE,
        );
    }

    detach(): void {
        if (this.page === null) {
            return;
        }
        this.page.removeEventListener(
            "input",
            this.changeTheCellProperty,
            LISTEN_BEFORE_REACT_RESETS_THE_TYPED_VALUE,
        );
        this.page = null;
    }

    private readonly changeTheCellProperty = (typed: Event): void => {
        const edit = typed.target;
        if (!(edit instanceof HTMLInputElement)) {
            return;
        }
        const key = edit.getAttribute("itemprop");
        if (key === null) {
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
        if (cell === undefined) {
            return;
        }
        const cellText = cell.serialize();
        const kind = Parser.deserializeKind(cellText);
        const attributes = Parser.deserializeAttributes(cellText);
        const changedAttributes = { ...attributes, [key]: edit.value };
        const folded = Parser.deserializeFolded(cellText);
        const source = Parser.deserializeSource(cellText);
        const changedCellText = Parser.serializeCell(
            kind,
            cell.uniqueId,
            changedAttributes,
            folded,
            source,
        );
        const cellType = CellRegistry.registeredCellType(kind);
        if (cellType === undefined) {
            return;
        }
        const changedCell = cellType.deserialize(changedCellText);
        this.authorDocument.setCell(changedCell);
        this.onDocumentChanged();
    };
}
