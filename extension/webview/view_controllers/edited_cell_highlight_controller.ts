export class EditedCellHighlightController {
    private page: HTMLElement | null = null;
    private highlightedEdits: HTMLElement[] = [];

    constructor(private readonly highlightColour: string) {}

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
        const textAreas = Array.from(this.page.querySelectorAll("textarea"));
        const inputs = Array.from(this.page.querySelectorAll("input"));
        const textAreasShowingTheText = textAreas.filter((textArea) =>
            textArea.value.includes(text),
        );
        const inputsShowingTheText = inputs.filter((input) =>
            input.value.includes(text),
        );
        const editsShowingTheText: HTMLElement[] = [
            ...textAreasShowingTheText,
            ...inputsShowingTheText,
        ];
        for (const edit of editsShowingTheText) {
            edit.style.backgroundColor = this.highlightColour;
        }
        this.highlightedEdits = editsShowingTheText;
    }

    private removeTheHighlight(): void {
        for (const edit of this.highlightedEdits) {
            edit.style.backgroundColor = "";
        }
        this.highlightedEdits = [];
    }
}
