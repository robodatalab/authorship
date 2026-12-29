import * as Cells from "authordoc/storydoc/cells/index";
import type * as RenderedDocument from "./rendered_document";

export class RenderedCharacter {
    constructor(
        private readonly document: RenderedDocument.RenderedDocument,
        private readonly cellId: string,
    ) {}

    get title(): string {
        return this.character.title;
    }

    get conceptIds(): string[] {
        return [...this.character.conceptIds];
    }

    set conceptIds(conceptIds: string[]) {
        const concepts = this.document.cellsWithIds(
            conceptIds,
            Cells.SalientConceptCell,
        );
        this.character.setConcepts(concepts);
        this.document.sendChange();
    }

    private get character(): Cells.CharacterCell {
        return this.document.story.cellWithId(
            this.cellId,
        ) as Cells.CharacterCell;
    }
}

export class RenderedPlace {
    constructor(
        private readonly document: RenderedDocument.RenderedDocument,
        private readonly cellId: string,
    ) {}

    get title(): string {
        return this.place.title;
    }

    get parentId(): string {
        return this.place.parentId;
    }

    set parentId(parentId: string) {
        const [parent] = this.document.cellsWithIds(
            [parentId],
            Cells.PlaceCell,
        );
        this.place.setParent(parent ?? null);
        this.document.sendChange();
    }

    private get place(): Cells.PlaceCell {
        return this.document.story.cellWithId(this.cellId) as Cells.PlaceCell;
    }
}

export class RenderedSalientConcept {
    constructor(
        readonly document: RenderedDocument.RenderedDocument,
        private readonly cellId: string,
    ) {}

    get title(): string {
        return this.concept.title;
    }

    get passages(): RenderedPassage[] {
        const passages: RenderedPassage[] = [];
        for (const reference of this.concept.references) {
            const passage = new RenderedPassage(this, reference);
            passages.push(passage);
        }
        return passages;
    }

    addSelectedText(): void {
        const wordsSelected = this.document.wordsSelected;
        if (wordsSelected === null) {
            return;
        }
        const referenceId = crypto.randomUUID();
        const reference = new Cells.SalientConceptReference(
            referenceId,
            wordsSelected,
        );
        this.concept.setReferences([...this.concept.references, reference]);
        this.document.sendChange();
    }

    removePassage(passageId: string): void {
        const referencesKept: Cells.SalientConceptReference[] = [];
        for (const reference of this.concept.references) {
            if (reference.referenceId !== passageId) {
                referencesKept.push(reference);
            }
        }
        this.concept.setReferences(referencesKept);
        this.document.sendChange();
    }

    private get concept(): Cells.SalientConceptCell {
        return this.document.story.cellWithId(
            this.cellId,
        ) as Cells.SalientConceptCell;
    }
}

export class RenderedPassage {
    readonly id: string;
    readonly words: string;

    constructor(
        private readonly concept: RenderedSalientConcept,
        reference: Cells.SalientConceptReference,
    ) {
        const { storyWords } = concept.document;
        this.id = reference.referenceId;
        this.words = storyWords.text(reference.storyWordRange);
    }

    remove(): void {
        this.concept.removePassage(this.id);
    }
}
