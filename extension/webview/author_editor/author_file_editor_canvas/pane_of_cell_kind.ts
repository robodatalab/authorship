import { CHARACTER } from "authordoc/cells/character_cell";
import { PLACE } from "authordoc/cells/place_cell";
import { PLOT } from "authordoc/cells/plot_cell";
import { SALIENT_CONCEPT } from "authordoc/cells/salient_concept_cell";

export const MANUSCRIPT_PANE = "Manuscript";

export const METADATA_PANE = "Metadata";

const KINDS_IN_THE_METADATA_PANE = new Set([
    PLOT,
    SALIENT_CONCEPT,
    CHARACTER,
    PLACE,
]);

export function paneHoldingTheKind(kind: string): string {
    return KINDS_IN_THE_METADATA_PANE.has(kind)
        ? METADATA_PANE
        : MANUSCRIPT_PANE;
}
