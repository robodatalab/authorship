export class EditedCellHighlightController {
    private page: HTMLElement | null = null;
    private highlightedEdit: HTMLElement | null = null;

    constructor(private readonly highlightColour: string) {}

    attach(page: HTMLElement): void {
        this.page = page;
        page.addEventListener("input", this.highlightTheEditedCell);
    }

    detach(): void {
        if (this.page === null) {
            return;
        }
        this.page.removeEventListener("input", this.highlightTheEditedCell);
        this.removeTheHighlight();
        this.page = null;
    }

    private readonly highlightTheEditedCell = (typed: Event): void => {
        const edit = typed.target;
        if (!(edit instanceof HTMLElement)) {
            return;
        }
        this.removeTheHighlight();
        edit.style.backgroundColor = this.highlightColour;
        this.highlightedEdit = edit;
    };

    private removeTheHighlight(): void {
        if (this.highlightedEdit === null) {
            return;
        }
        this.highlightedEdit.style.backgroundColor = "";
        this.highlightedEdit = null;
    }
}
