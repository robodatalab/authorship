import type * as AuthorFileSession from "../../document_session/author_file_session";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as CommandSerialization from "../../messaging/command_serialization";
import type * as RuntimeCommand from "./runtime_command";

export const REMOVE_REFERENCE_FROM_SALIENT_CONCEPT =
    "removeReferenceFromSalientConcept";

@CommandSerialization.registerCommand
export class RemoveReferenceFromSalientConceptCommand
    implements RuntimeCommand.RuntimeCommand
{
    constructor(
        private readonly annotationCellId: string,
        private readonly referenceId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const annotation = story.cellWithId(this.annotationCellId);
            if (
                !(annotation instanceof SalientConceptCell.SalientConceptCell)
            ) {
                return story;
            }
            const referencesKept = annotation.references.filter(
                (reference) => reference.referenceId !== this.referenceId,
            );
            annotation.setReferences(referencesKept);
            return story;
        });
    }
}
