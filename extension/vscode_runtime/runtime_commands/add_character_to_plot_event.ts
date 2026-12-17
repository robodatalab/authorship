import type * as AuthorFileSession from "../author_file_session";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";

@CommandSerialization.registerCommand
export class AddCharacterToPlotEventCommand
    implements VscodeCommandExecutor.RuntimeCommand
{
    constructor(
        private readonly annotationCellId: string,
        private readonly nodeId: string,
        private readonly characterCellId: string,
    ) {}

    invoke(session: AuthorFileSession.AuthorFileSession): void {
        session.modifyDocument((story) => {
            const plot = story.cellWithId(this.annotationCellId);
            if (!(plot instanceof PlotCell.PlotCell)) {
                return story;
            }
            const event = plot.nodes.find(
                (node) => node.nodeId === this.nodeId,
            );
            if (event === undefined) {
                return story;
            }
            const character = story.cellWithId(this.characterCellId);
            if (!(character instanceof CharacterCell.CharacterCell)) {
                return story;
            }
            const referenced = event.characters(story);
            if (
                referenced.some(
                    (cell) => cell.uniqueId === this.characterCellId,
                )
            ) {
                return story;
            }
            const characters = [...referenced, character];
            event.setCharacters(characters);
            return story;
        });
    }
}
