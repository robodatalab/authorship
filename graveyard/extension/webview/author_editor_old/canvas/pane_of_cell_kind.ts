import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";

export const MANUSCRIPT_PANE = "Manuscript";

export const METADATA_PANE = "Metadata";

const KINDS_IN_THE_METADATA_PANE = new Set([
    PlotCell.PLOT,
    SalientConceptCell.SALIENT_CONCEPT,
    CharacterCell.CHARACTER,
    PlaceCell.PLACE,
]);

export function paneHoldingTheKind(kind: string): string {
    return KINDS_IN_THE_METADATA_PANE.has(kind)
        ? METADATA_PANE
        : MANUSCRIPT_PANE;
}
