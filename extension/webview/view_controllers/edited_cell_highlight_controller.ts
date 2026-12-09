import type * as Storydoc from "authordoc/storydoc";

export class EditedCellHighlightController {
    private page: HTMLElement | null = null;
    private highlightedFields: HTMLElement[] = [];

    constructor(
        private readonly authorDocument: Storydoc.Document,
        private readonly highlightColour: string,
    ) {}

    attach(page: HTMLElement): void {
        this.page = page;
    }

    detach(): void {
        if (this.page === null) {
            return;
        }
        this.removeTheHighlight();
        this.page = null;
    }

    highlightText(text: string): void {
        if (this.page === null) {
            return;
        }
        this.removeTheHighlight();
        const fieldList = this.page.querySelectorAll<HTMLElement>("[itemprop]");
        const fields = Array.from(fieldList);
        const fieldsShowingTheText = fields.filter((field) => {
            const fieldValue = this.cellFieldValue(field);
            return fieldValue.includes(text);
        });
        for (const field of fieldsShowingTheText) {
            field.style.backgroundColor = this.highlightColour;
        }
        this.highlightedFields = fieldsShowingTheText;
    }

    private cellFieldValue(field: HTMLElement): string {
        const fieldName = field.getAttribute("itemprop");
        const item = field.closest("[itemscope]");
        if (fieldName === null || item === null) {
            return "";
        }
        const cellId = item.getAttribute("itemid");
        if (cellId === null) {
            return "";
        }
        const cell = this.authorDocument.cellWithId(cellId);
        if (cell === undefined) {
            return "";
        }
        const fieldValue: unknown = Reflect.get(cell, fieldName);
        if (typeof fieldValue !== "string") {
            return "";
        }
        return fieldValue;
    }

    private removeTheHighlight(): void {
        for (const field of this.highlightedFields) {
            field.style.backgroundColor = "";
        }
        this.highlightedFields = [];
    }
}
