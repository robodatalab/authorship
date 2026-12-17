import type * as AuthorFileSession from "../author_file_session";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

export const REMOVE_REFERENCE_FROM_SALIENT_CONCEPT =
    "removeReferenceFromSalientConcept";

@CommandSerialization.registerCommand
export class RemoveReferenceFromSalientConceptCommand
    implements VscodeCommandExecutor.RuntimeCommand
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
