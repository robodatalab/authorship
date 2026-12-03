import * as React from "react";
import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as AuthorFileEditorReorderableList from "../author_editor/AuthorFileEditorReorderableList";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as AuthorFileEditorCellReferences from "./AuthorFileEditorCellReferences";
import * as AuthorFileEditorPlotEvent from "./AuthorFileEditorPlotEvent";
import * as AuthorFileEditorPlotTrajectoryLanes from "./AuthorFileEditorPlotTrajectoryLanes";
import * as AuthorFileEditorStoryAnnotationShownInTheManuscript from "./AuthorFileEditorStoryAnnotationShownInTheManuscript";
import * as AuthorFileEditorSelectionFence from "../author_editor/AuthorFileEditorSelectionFence";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as SalientConceptsIterator from "authordoc/iterators/salient_concepts_iterator";
import * as StoryAnnotationsIterator from "authordoc/iterators/story_annotations_iterator";
import type * as Storydoc from "authordoc/storydoc";
import "./StoryAnnotationCells.css";

const ADD_AN_EVENT =
    "Add an event to the trajectory, told by the selected words if any are selected";
const PLOT_CONCEPTS_WORDING: AuthorFileEditorCellReferences.AuthorFileEditorCellReferencesWording =
    {
        heading: "Concepts",
        referenceOne: "Reference a salient concept from this plot",
        stopReferencing: "Stop referencing this concept",
        noneReferenced: "No concepts referenced yet",
        untitled: "Untitled concept",
    };
const PLOT_CHARACTERS_WORDING: AuthorFileEditorCellReferences.AuthorFileEditorCellReferencesWording =
    {
        heading: "Main characters",
        referenceOne: "Follow a character throughout this plot",
        stopReferencing: "Stop following this character",
        noneReferenced: "No main characters followed yet",
        untitled: "Untitled character",
    };

interface AuthorFileEditorPlotCellProps {
    cell: PlotCell.PlotCell;
    story: Storydoc.Document;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorPlotCell({
    cell,
    story,
    sendMessagesToVscode,
}: AuthorFileEditorPlotCellProps) {
    const {
        storyAnnotationsSelected,
        storyTextSelected,
        selectTheStoryAnnotation,
        selectThePassage,
    } = AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const plotSelected =
        storyAnnotationsSelected[PlotCell.PLOT] ??
        AuthorFileEditorSelectionFence.NO_STORY_ANNOTATION_SELECTED;
    const isShownInTheManuscript =
        plotSelected.annotationCellId === cell.uniqueId;
    const eventIdSelected = isShownInTheManuscript
        ? plotSelected.passageId
        : null;
    const timesTheHostWroteIt =
        AuthorFileEditorCell.useAuthorFileEditorCellTimesTheHostWroteIt();
    const passages = React.useMemo(() => {
        const plotsInTheStory =
            new StoryAnnotationsIterator.StoryAnnotationsIterator(
                story,
                PlotCell.PLOT,
            );
        const plotInTheStory = Array.from(plotsInTheStory).find(
            (plot) => plot.annotationCellId === cell.uniqueId,
        );
        return plotInTheStory?.passages ?? [];
    }, [story, cell.uniqueId]);
    const nodeIds = cell.nodes.map((node) => node.nodeId);
    const conceptsReferenced = cell.concepts(story);
    const conceptIdsReferenced = conceptsReferenced.map(
        (concept) => concept.uniqueId,
    );
    const conceptsInTheStory =
        new SalientConceptsIterator.SalientConceptsIterator(story);
    const conceptsToChoose = [...conceptsInTheStory].filter(
        (concept) => !conceptIdsReferenced.includes(concept.uniqueId),
    );
    const charactersFollowed = cell.characters(story);
    const characterIdsFollowed = charactersFollowed.map(
        (character) => character.uniqueId,
    );
    const charactersInTheStory = story.cells.filter(
        (storyCell) => storyCell instanceof CharacterCell.CharacterCell,
    );
    const charactersToFollow = charactersInTheStory.filter(
        (character) => !characterIdsFollowed.includes(character.uniqueId),
    );
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Title",
            said: cell.title,
            onSaid: (title) => {
                const retitled = cell.clone();
                retitled.setTitle(title);
                SendRuntimeCommands.replaceTheCell(
                    sendMessagesToVscode,
                    retitled,
                );
            },
        },
    ];

    function selectTheEvent(nodeId: string): void {
        if (!isShownInTheManuscript) {
            selectTheStoryAnnotation(PlotCell.PLOT, cell.uniqueId);
        }
        selectThePassage(PlotCell.PLOT, nodeId);
    }

    // Selected words tell the event added; with none selected, the event is
    // added untold, and selected for the author to say what it is.
    function addAnEvent(): void {
        if (storyTextSelected !== null) {
            sendMessagesToVscode({
                type: "invoke",
                commandName: "assignStoryTextToPlot",
                commandArguments: {
                    annotationCellId: cell.uniqueId,
                    ...storyTextSelected,
                },
            });
            return;
        }
        const nodeId = crypto.randomUUID();
        sendMessagesToVscode({
            type: "invoke",
            commandName: "addEventToPlot",
            commandArguments: { annotationCellId: cell.uniqueId, nodeId },
        });
        selectTheEvent(nodeId);
    }

    function moveTheNode(nodeId: string, inPlaceOfNodeId: string): void {
        sendMessagesToVscode({
            type: "invoke",
            commandName: "moveNodeInPlot",
            commandArguments: {
                annotationCellId: cell.uniqueId,
                nodeId,
                inPlaceOfNodeId,
            },
        });
    }

    function connect(fromNodeId: string, toNodeId: string): void {
        sendMessagesToVscode({
            type: "invoke",
            commandName: "addEdgeToPlot",
            commandArguments: {
                annotationCellId: cell.uniqueId,
                fromNodeId,
                toNodeId,
            },
        });
    }

    function disconnect(edgeId: string): void {
        sendMessagesToVscode({
            type: "invoke",
            commandName: "removeEdgeFromPlot",
            commandArguments: {
                annotationCellId: cell.uniqueId,
                edgeId,
            },
        });
    }

    function drawTheLanes(
        nodeIdsShown: readonly string[],
        nodeIdDragged: string | null,
        heightOfEachEvent: readonly number[],
    ): React.ReactNode {
        return (
            <AuthorFileEditorPlotTrajectoryLanes.AuthorFileEditorPlotTrajectoryLanes
                nodeIds={nodeIdsShown}
                edges={cell.edges}
                heightOfEachRow={heightOfEachEvent}
                nodeIdSelected={eventIdSelected}
                nodeIdDragged={nodeIdDragged}
                onNodeClicked={selectTheEvent}
                onConnected={connect}
                onDisconnected={disconnect}
            />
        );
    }

    function drawTheEvent(
        nodeId: string,
        dragging: AuthorFileEditorReorderableList.AuthorFileEditorReorderableListItemDragging,
    ): React.ReactNode {
        const plotNode = cell.getNodeById(nodeId);
        // An event the story does not tell yet has no passage.
        const passage =
            passages.find((inTheStory) => inTheStory.passageId === nodeId) ??
            null;
        return (
            <AuthorFileEditorPlotEvent.AuthorFileEditorPlotEvent
                story={story}
                plotCellId={cell.uniqueId}
                plotNode={plotNode}
                passage={passage}
                isSelected={nodeId === eventIdSelected}
                storyTextSelected={storyTextSelected}
                onSelected={() => selectTheEvent(nodeId)}
                onDragStarted={dragging.onDragStarted}
                onDragEnded={dragging.onDragEnded}
                sendMessagesToVscode={sendMessagesToVscode}
            />
        );
    }

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell
            actions={
                <AuthorFileEditorStoryAnnotationShownInTheManuscript.AuthorFileEditorStoryAnnotationShownInTheManuscript
                    cellKind={PlotCell.PLOT}
                    annotationCellId={cell.uniqueId}
                    isShown={isShownInTheManuscript}
                />
            }
        >
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Plot
                <AuthorFileEditorCell.AuthorFileEditorCellHeaderTitle
                    title={cell.title}
                />
            </AuthorFileEditorCell.AuthorFileEditorCellHeader>
            <AuthorFileEditorCell.AuthorFileEditorCellBody>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <AuthorFileEditorCellFields.AuthorFileEditorCellFields
                        fields={fields}
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <MarkdownEditor.MarkdownEditor
                        cellId={cell.uniqueId}
                        markdown={cell.overview}
                        timesTheHostWroteIt={timesTheHostWroteIt}
                        onMarkdownCommitted={(overview) =>
                            sendMessagesToVscode({
                                type: "invoke",
                                commandName: "redescribePlot",
                                commandArguments: {
                                    annotationCellId: cell.uniqueId,
                                    overview,
                                },
                            })
                        }
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <AuthorFileEditorCellReferences.AuthorFileEditorCellReferences
                        className="author-file-editor-plot-concepts"
                        referencedCells={conceptsReferenced}
                        cellsToChoose={conceptsToChoose}
                        wording={PLOT_CONCEPTS_WORDING}
                        onReferenced={(conceptCellId) =>
                            sendMessagesToVscode({
                                type: "invoke",
                                commandName: "addConceptToPlot",
                                commandArguments: {
                                    annotationCellId: cell.uniqueId,
                                    conceptCellId,
                                },
                            })
                        }
                        onStoppedReferencing={(conceptCellId) =>
                            sendMessagesToVscode({
                                type: "invoke",
                                commandName: "removeConceptFromPlot",
                                commandArguments: {
                                    annotationCellId: cell.uniqueId,
                                    conceptCellId,
                                },
                            })
                        }
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <AuthorFileEditorCellReferences.AuthorFileEditorCellReferences
                        className="author-file-editor-plot-characters"
                        referencedCells={charactersFollowed}
                        cellsToChoose={charactersToFollow}
                        wording={PLOT_CHARACTERS_WORDING}
                        onReferenced={(characterCellId) =>
                            sendMessagesToVscode({
                                type: "invoke",
                                commandName: "addCharacterToPlot",
                                commandArguments: {
                                    annotationCellId: cell.uniqueId,
                                    characterCellId,
                                },
                            })
                        }
                        onStoppedReferencing={(characterCellId) =>
                            sendMessagesToVscode({
                                type: "invoke",
                                commandName: "removeCharacterFromPlot",
                                commandArguments: {
                                    annotationCellId: cell.uniqueId,
                                    characterCellId,
                                },
                            })
                        }
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <div className="author-file-editor-story-annotation-passages-heading">
                        <h4>Trajectory</h4>
                        <button
                            type="button"
                            className="author-file-editor-story-annotation-assign"
                            title={ADD_AN_EVENT}
                            aria-label={ADD_AN_EVENT}
                            onClick={addAnEvent}
                        >
                            <i className="codicon codicon-add" />
                        </button>
                    </div>
                    {cell.nodes.length === 0 ? (
                        <div className="author-file-editor-idle">
                            No events in the trajectory yet
                        </div>
                    ) : (
                        <AuthorFileEditorReorderableList.AuthorFileEditorReorderableList
                            itemIds={nodeIds}
                            onMoved={moveTheNode}
                            drawTheItem={drawTheEvent}
                            drawBesideTheItems={drawTheLanes}
                        />
                    )}
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: PlotCell.PLOT,
    menuLabel: "Plot",
    insertMenuGroup: "primary",
});
