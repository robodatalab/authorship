// CHANGE 1: the place that manages highlights
import type * as TextReference from "./text_reference";

export type SendHighlights = (
    highlights: Record<string, TextReference.TextReference[]>,
) => void;

export class HighlightManager {
    private readonly highlights = new Map<
        string,
        TextReference.TextReference[]
    >();

    constructor(private readonly sendHighlights: SendHighlights) {}

    onAttached(session: unknown): void {}

    onDetached(session: unknown): void {}

    setHighlights(
        commandType: string,
        highlights: TextReference.TextReference[],
    ): void {
        this.highlights.set(commandType, [...highlights]);
        this.send();
    }

    updateHighlights(
        update: (highlights: TextReference.TextReference[]) => void,
    ): void {
        const allHighlights = [...this.highlights.values()].flat();
        update(allHighlights);
        this.send();
    }

    private send(): void {
        const highlights = Object.fromEntries(this.highlights);
        this.sendHighlights(highlights);
    }
}
