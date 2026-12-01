import type * as AuthorFileEditorSession from "../author_file_editor_session";
import * as AddCharacterToPlot from "./add_character_to_plot";
import * as AddCharacterToPlotEvent from "./add_character_to_plot_event";
import * as AddConceptToCharacter from "./add_concept_to_character";
import * as AddConceptToPlot from "./add_concept_to_plot";
import * as AddEdgeToPlot from "./add_edge_to_plot";
import * as AddEventToPlot from "./add_event_to_plot";
import * as AnswerTheStoryGeneration from "./answer_the_story_generation";
import * as AssignStoryTextToPlot from "./assign_story_text_to_plot";
import * as AssignStoryTextToPlotEvent from "./assign_story_text_to_plot_event";
import * as AssignStoryTextToSalientConcept from "./assign_story_text_to_salient_concept";
import * as ChangePlotEvent from "./change_plot_event";
import * as CheckProse from "./check_prose";
import * as DeleteCell from "./delete_cell";
import * as DivideIntoParts from "./divide_into_parts";
import * as ExportEpub from "./export_epub";
import * as ExportMarkdown from "./export_markdown";
import * as FindInTheDocument from "./find_in_the_document";
import * as FixProse from "./fix_prose";
import * as FixStyle from "./fix_style";
import * as FoldAll from "./fold_all";
import * as FoldCell from "./fold_cell";
import * as GenerateStory from "./generate_story";
import * as ImportMarkdown from "./import_markdown";
import * as InsertCell from "./insert_cell";
import * as InvokeNamedCommand from "./invoke_named_command";
import * as MoveCell from "./move_cell";
import * as MoveNodeInPlot from "./move_node_in_plot";
import * as MovePlace from "./move_place";
import * as OpenAsText from "./open_as_text";
import * as QuitTheStoryGeneration from "./quit_the_story_generation";
import * as RedescribePlot from "./redescribe_plot";
import * as RemoveCharacterFromPlot from "./remove_character_from_plot";
import * as RemoveCharacterFromPlotEvent from "./remove_character_from_plot_event";
import * as RemoveConceptFromCharacter from "./remove_concept_from_character";
import * as RemoveConceptFromPlot from "./remove_concept_from_plot";
import * as RemoveEdgeFromPlot from "./remove_edge_from_plot";
import * as RemoveNodeFromPlot from "./remove_node_from_plot";
import * as RemoveReferenceFromSalientConcept from "./remove_reference_from_salient_concept";
import * as RemoveStoryTextFromPlotEvent from "./remove_story_text_from_plot_event";
import * as ReplaceCell from "./replace_cell";
import * as ReviewTheSuggestion from "./review_the_suggestion";
import * as RunAll from "./run_all";
import * as SendDocument from "./send_document";
import * as SetCellBeingEdited from "./set_cell_being_edited";
import * as TypeInCell from "./type_in_cell";
import * as WriteBlurb from "./write_blurb";
import * as WriteStorySoFar from "./write_story_so_far";
import * as WriteTableOfContents from "./write_table_of_contents";

export interface RuntimeCommand {
    invoke(
        session: AuthorFileEditorSession.AuthorFileEditorSession,
    ): void | Promise<void>;
}

const RUNTIME_COMMAND_DESERIALIZERS = new Map<
    string,
    (serialized: Record<string, unknown>) => RuntimeCommand
>([
    [
        AddCharacterToPlot.ADD_CHARACTER_TO_PLOT,
        AddCharacterToPlot.AddCharacterToPlotCommand.deserialize,
    ],
    [
        AddCharacterToPlotEvent.ADD_CHARACTER_TO_PLOT_EVENT,
        AddCharacterToPlotEvent.AddCharacterToPlotEventCommand.deserialize,
    ],
    [
        AddConceptToCharacter.ADD_CONCEPT_TO_CHARACTER,
        AddConceptToCharacter.AddConceptToCharacterCommand.deserialize,
    ],
    [
        AddConceptToPlot.ADD_CONCEPT_TO_PLOT,
        AddConceptToPlot.AddConceptToPlotCommand.deserialize,
    ],
    [
        AddEdgeToPlot.ADD_EDGE_TO_PLOT,
        AddEdgeToPlot.AddEdgeToPlotCommand.deserialize,
    ],
    [
        AddEventToPlot.ADD_EVENT_TO_PLOT,
        AddEventToPlot.AddEventToPlotCommand.deserialize,
    ],
    [
        AnswerTheStoryGeneration.ANSWER_THE_STORY_GENERATION,
        AnswerTheStoryGeneration.AnswerTheStoryGenerationCommand.deserialize,
    ],
    [
        AssignStoryTextToPlot.ASSIGN_STORY_TEXT_TO_PLOT,
        AssignStoryTextToPlot.AssignStoryTextToPlotCommand.deserialize,
    ],
    [
        AssignStoryTextToPlotEvent.ASSIGN_STORY_TEXT_TO_PLOT_EVENT,
        AssignStoryTextToPlotEvent.AssignStoryTextToPlotEventCommand
            .deserialize,
    ],
    [
        AssignStoryTextToSalientConcept.ASSIGN_STORY_TEXT_TO_SALIENT_CONCEPT,
        AssignStoryTextToSalientConcept.AssignStoryTextToSalientConceptCommand
            .deserialize,
    ],
    [
        ChangePlotEvent.CHANGE_PLOT_EVENT,
        ChangePlotEvent.ChangePlotEventCommand.deserialize,
    ],
    [CheckProse.CHECK_PROSE, CheckProse.CheckProseCommand.deserialize],
    [DeleteCell.DELETE_CELL, DeleteCell.DeleteCellCommand.deserialize],
    [
        DivideIntoParts.DIVIDE_INTO_PARTS,
        DivideIntoParts.DivideIntoPartsCommand.deserialize,
    ],
    [ExportEpub.EXPORT_EPUB, ExportEpub.ExportEpubCommand.deserialize],
    [
        ExportMarkdown.EXPORT_MARKDOWN,
        ExportMarkdown.ExportMarkdownCommand.deserialize,
    ],
    [
        FindInTheDocument.FIND_IN_THE_DOCUMENT,
        FindInTheDocument.FindInTheDocumentCommand.deserialize,
    ],
    [
        FindInTheDocument.REPLACE_FIND_MATCHES,
        FindInTheDocument.ReplaceFindMatchesCommand.deserialize,
    ],
    [FixProse.FIX_PROSE, FixProse.FixProseCommand.deserialize],
    [FixStyle.FIX_STYLE, FixStyle.FixStyleCommand.deserialize],
    [FoldAll.FOLD_ALL, FoldAll.FoldAllCommand.deserializeFoldAll],
    [FoldAll.UNFOLD_ALL, FoldAll.FoldAllCommand.deserializeUnfoldAll],
    [FoldCell.FOLD_CELL, FoldCell.FoldCellCommand.deserializeFoldCell],
    [FoldCell.UNFOLD_CELL, FoldCell.FoldCellCommand.deserializeUnfoldCell],
    [
        GenerateStory.GENERATE_STORY,
        GenerateStory.GenerateStoryCommand.deserialize,
    ],
    [
        ImportMarkdown.IMPORT_MARKDOWN,
        ImportMarkdown.ImportMarkdownCommand.deserialize,
    ],
    [InsertCell.INSERT_CELL, InsertCell.InsertCellCommand.deserialize],
    [InvokeNamedCommand.INVOKE_NAMED_COMMAND, deserializeInvokeNamedCommand],
    [MoveCell.MOVE_CELL, MoveCell.MoveCellCommand.deserialize],
    [
        MoveNodeInPlot.MOVE_NODE_IN_PLOT,
        MoveNodeInPlot.MoveNodeInPlotCommand.deserialize,
    ],
    [MovePlace.MOVE_PLACE, MovePlace.MovePlaceCommand.deserialize],
    [OpenAsText.OPEN_AS_TEXT, OpenAsText.OpenAsTextCommand.deserialize],
    [
        QuitTheStoryGeneration.QUIT_THE_STORY_GENERATION,
        QuitTheStoryGeneration.QuitTheStoryGenerationCommand.deserialize,
    ],
    [
        RedescribePlot.REDESCRIBE_PLOT,
        RedescribePlot.RedescribePlotCommand.deserialize,
    ],
    [
        RemoveCharacterFromPlot.REMOVE_CHARACTER_FROM_PLOT,
        RemoveCharacterFromPlot.RemoveCharacterFromPlotCommand.deserialize,
    ],
    [
        RemoveCharacterFromPlotEvent.REMOVE_CHARACTER_FROM_PLOT_EVENT,
        RemoveCharacterFromPlotEvent.RemoveCharacterFromPlotEventCommand
            .deserialize,
    ],
    [
        RemoveConceptFromCharacter.REMOVE_CONCEPT_FROM_CHARACTER,
        RemoveConceptFromCharacter.RemoveConceptFromCharacterCommand
            .deserialize,
    ],
    [
        RemoveConceptFromPlot.REMOVE_CONCEPT_FROM_PLOT,
        RemoveConceptFromPlot.RemoveConceptFromPlotCommand.deserialize,
    ],
    [
        RemoveEdgeFromPlot.REMOVE_EDGE_FROM_PLOT,
        RemoveEdgeFromPlot.RemoveEdgeFromPlotCommand.deserialize,
    ],
    [
        RemoveNodeFromPlot.REMOVE_NODE_FROM_PLOT,
        RemoveNodeFromPlot.RemoveNodeFromPlotCommand.deserialize,
    ],
    [
        RemoveReferenceFromSalientConcept.REMOVE_REFERENCE_FROM_SALIENT_CONCEPT,
        RemoveReferenceFromSalientConcept
            .RemoveReferenceFromSalientConceptCommand.deserialize,
    ],
    [
        RemoveStoryTextFromPlotEvent.REMOVE_STORY_TEXT_FROM_PLOT_EVENT,
        RemoveStoryTextFromPlotEvent.RemoveStoryTextFromPlotEventCommand
            .deserialize,
    ],
    [ReplaceCell.REPLACE_CELL, ReplaceCell.ReplaceCellCommand.deserialize],
    [
        ReviewTheSuggestion.REVIEW_THE_SUGGESTION,
        ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize,
    ],
    [RunAll.RUN_ALL, RunAll.RunAllCommand.deserialize],
    [SendDocument.SEND_DOCUMENT, SendDocument.SendDocumentCommand.deserialize],
    [
        SetCellBeingEdited.SET_CELL_BEING_EDITED,
        SetCellBeingEdited.SetCellBeingEditedCommand.deserialize,
    ],
    [TypeInCell.TYPE_IN_CELL, TypeInCell.TypeInCellCommand.deserialize],
    [WriteBlurb.WRITE_BLURB, WriteBlurb.WriteBlurbCommand.deserialize],
    [
        WriteStorySoFar.WRITE_STORY_SO_FAR,
        WriteStorySoFar.WriteStorySoFarCommand.deserialize,
    ],
    [
        WriteTableOfContents.WRITE_TABLE_OF_CONTENTS,
        WriteTableOfContents.WriteTableOfContentsCommand.deserialize,
    ],
]);

export function deserializeNamedRuntimeCommand(
    commandName: string,
    serialized: Record<string, unknown>,
): RuntimeCommand {
    const deserialize = RUNTIME_COMMAND_DESERIALIZERS.get(commandName);
    if (deserialize === undefined) {
        throw new Error(`No runtime command has the type "${commandName}"`);
    }
    const command = deserialize(serialized);
    return command;
}

function deserializeInvokeNamedCommand(
    serialized: Record<string, unknown>,
): InvokeNamedCommand.InvokeNamedCommand {
    const commandName = serialized.commandName as string;
    const commandArguments = serialized.commandArguments as Record<
        string,
        unknown
    >;
    const command = deserializeNamedRuntimeCommand(
        commandName,
        commandArguments,
    );
    const invokeNamedCommand = new InvokeNamedCommand.InvokeNamedCommand(
        command,
    );
    return invokeNamedCommand;
}

export function deserializeRuntimeCommand(
    serialized: Record<string, unknown>,
): RuntimeCommand {
    const type = serialized.type as string;
    const command = deserializeNamedRuntimeCommand(type, serialized);
    return command;
}
