import * as ReactBootstrap from "react-bootstrap";
import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import type * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as ComponentZoomController from "../controllers/component_zoom_controller";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorFileEditorCellReferences from "./AuthorFileEditorCellReferences";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import type * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import type * as StoryAnnotationsIterator from "authordoc/iterators/story_annotations_iterator";
import type * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import type * as Storydoc from "authordoc/storydoc";
import "./StoryAnnotationCells.css";

const TOLD_BY_NO_WORDS = "Not told in the story yet";
const TAKE_THE_NODE_OUT = "Take this event out of the trajectory";
const ASSIGN_THE_WORDS_SELECTED = "Assign the selected words to this event";
const DELETE_THE_STORY_TEXT = "Delete the story text of this event";
const EVENT_PLACE_WORDING: AuthorFileEditorCellReferences.AuthorFileEditorCellReferencesWording =
    {
        heading: "Place",
        referenceOne: "Choose the place the event happens in",
        stopReferencing: "Take the event out of this place",
        noneReferenced: "No place chosen yet",
        untitled: "Untitled place",
    };
const EVENT_CHARACTERS_WORDING: AuthorFileEditorCellReferences.AuthorFileEditorCellReferencesWording =
    {
        heading: "Characters",
        referenceOne: "Add a character to this event",
        stopReferencing: "Take this character out of the event",
        noneReferenced: "No characters in the event yet",
        untitled: "Untitled character",
    };

interface AuthorFileEditorPlotEventProps {
    story: Storydoc.Document;
    plotCellId: string;
    plotNode: PlotCell.PlotNode;
    passage: StoryAnnotationsIterator.StoryPassage | null;
    isSelected: boolean;
    storyTextSelected: StoryWordsIterator.StoryTextSpan | null;
    onSelected: () => void;
    onDragStarted: () => void;
    onDragEnded: () => void;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

// An event in a plot's trajectory: what it is, when and where it
// happens, and the story text that tells it.
export function AuthorFileEditorPlotEvent({
    story,
    plotCellId,
    plotNode,
    passage,
    isSelected,
    storyTextSelected,
    onSelected,
    onDragStarted,
    onDragEnded,
    sendMessagesToVscode,
}: AuthorFileEditorPlotEventProps) {
    const timesTheHostWroteIt =
        AuthorFileEditorCell.useAuthorFileEditorCellTimesTheHostWroteIt();

    function zoomOnStoryText(
        storyWordRange: StoryWordRange.StoryWordRange,
    ): void {
        const storyWords = new StoryWordsIterator.StoryWordsIterator(story);
        const storyTextSpans = storyWords.spans(storyWordRange);
        const firstSpan = storyTextSpans[0] ?? null;
        if (firstSpan === null) {
            return;
        }
        ComponentZoomController.ComponentZoomController.zoomOnText(
            firstSpan.cellId,
            firstSpan.startCharacterOffsetInCell,
            firstSpan.endCharacterOffsetInCell,
        );
    }

    // Only what changed is sent, for the host to say of the event as the plot
    // stands there: the plot this page drew may be behind it.
    function sayOfTheEvent(field: string, said: string): void {
        sendMessagesToVscode({
            type: "invoke",
            commandName: "changePlotEvent",
            commandArguments: {
                annotationCellId: plotCellId,
                nodeId: plotNode.nodeId,
                field,
                said,
            },
        });
    }

    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Timestamp",
            said: plotNode.timestamp,
            placeholder: "Story time",
            onSaid: (timestamp) => sayOfTheEvent("timestamp", timestamp),
        },
    ];
    const place = plotNode.place(story);
    const placeReferenced = place === undefined ? [] : [place];
    const placesInTheStory = story.cells.filter(
        (cell) => cell instanceof PlaceCell.PlaceCell,
    );
    const placesToChoose = placesInTheStory.filter(
        (other) => other.uniqueId !== plotNode.placeId,
    );
    const charactersReferenced = plotNode.characters(story);
    const charactersInTheStory = story.cells.filter(
        (cell) => cell instanceof CharacterCell.CharacterCell,
    );
    const charactersToChoose = charactersInTheStory.filter(
        (character) => !plotNode.characterIds.includes(character.uniqueId),
    );

    function sayOfTheEventsCharacter(
        commandName: string,
        characterCellId: string,
    ): void {
        sendMessagesToVscode({
            type: "invoke",
            commandName,
            commandArguments: {
                annotationCellId: plotCellId,
                nodeId: plotNode.nodeId,
                characterCellId,
            },
        });
    }

    return (
        <div
            className={
                isSelected
                    ? "author-file-editor-plot-event author-file-editor-plot-event-selected"
                    : "author-file-editor-plot-event"
            }
        >
            <AuthorFileEditorCell.AuthorFileEditorCellState
                cellCommands={[]}
                cellId={plotNode.nodeId}
                cellIsFolded={false}
                timesTheHostWroteIt={timesTheHostWroteIt}
                onDragStarted={onDragStarted}
                onDragEnded={onDragEnded}
                sendMessagesToVscode={sendMessagesToVscode}
            >
                <ReactBootstrap.Card>
                    <ReactBootstrap.Card.Header className="d-flex align-items-center gap-2">
                        Event
                        <AuthorFileEditorCell.AuthorFileEditorCellActions>
                            <ReactBootstrap.Button
                                variant="outline-secondary"
                                title={TAKE_THE_NODE_OUT}
                                aria-label={TAKE_THE_NODE_OUT}
                                onClick={() =>
                                    sendMessagesToVscode({
                                        type: "invoke",
                                        commandName: "removeNodeFromPlot",
                                        commandArguments: {
                                            annotationCellId: plotCellId,
                                            nodeId: plotNode.nodeId,
                                        },
                                    })
                                }
                            >
                                <i className="codicon codicon-close" />
                            </ReactBootstrap.Button>
                        </AuthorFileEditorCell.AuthorFileEditorCellActions>
                    </ReactBootstrap.Card.Header>
                    <ReactBootstrap.ListGroup variant="flush">
                        <ReactBootstrap.ListGroup.Item>
                            <AuthorFileEditorCellFields.AuthorFileEditorCellFields
                                fields={fields}
                            />
                        </ReactBootstrap.ListGroup.Item>
                        <ReactBootstrap.ListGroup.Item>
                            <MarkdownEditor.MarkdownEditor
                                id={plotNode.nodeId}
                                disabled={true}
                                markdown={plotNode.summary}
                                onChanged={(summary) =>
                                    sayOfTheEvent("summary", summary)
                                }
                            />
                        </ReactBootstrap.ListGroup.Item>
                        <ReactBootstrap.ListGroup.Item>
                            <AuthorFileEditorCellReferences.AuthorFileEditorCellReferences
                                className="author-file-editor-plot-event-place"
                                referencedCells={placeReferenced}
                                cellsToChoose={placesToChoose}
                                wording={EVENT_PLACE_WORDING}
                                onReferenced={(placeCellId) =>
                                    sayOfTheEvent("place", placeCellId)
                                }
                                onStoppedReferencing={() =>
                                    sayOfTheEvent("place", "")
                                }
                            />
                        </ReactBootstrap.ListGroup.Item>
                        <ReactBootstrap.ListGroup.Item>
                            <AuthorFileEditorCellReferences.AuthorFileEditorCellReferences
                                className="author-file-editor-plot-event-characters"
                                referencedCells={charactersReferenced}
                                cellsToChoose={charactersToChoose}
                                wording={EVENT_CHARACTERS_WORDING}
                                onReferenced={(characterCellId) =>
                                    sayOfTheEventsCharacter(
                                        "addCharacterToPlotEvent",
                                        characterCellId,
                                    )
                                }
                                onStoppedReferencing={(characterCellId) =>
                                    sayOfTheEventsCharacter(
                                        "removeCharacterFromPlotEvent",
                                        characterCellId,
                                    )
                                }
                            />
                        </ReactBootstrap.ListGroup.Item>
                        <ReactBootstrap.ListGroup.Item>
                            <div className="author-file-editor-story-annotation-passages-heading">
                                <h4>Story text</h4>
                            </div>
                            <ul className="author-file-editor-story-annotation-passages author-file-editor-plot-event-story-text">
                                <li className="author-file-editor-story-annotation-passage">
                                    {passage === null ? (
                                        <span className="author-file-editor-plot-event-untold">
                                            {TOLD_BY_NO_WORDS}
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            className="author-file-editor-story-annotation-passage-shown"
                                            title={passage.coveredText}
                                            onClick={() => {
                                                onSelected();
                                                zoomOnStoryText(passage);
                                            }}
                                        >
                                            {passage.coveredText}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="author-file-editor-story-annotation-assign"
                                        title={ASSIGN_THE_WORDS_SELECTED}
                                        aria-label={ASSIGN_THE_WORDS_SELECTED}
                                        disabled={storyTextSelected === null}
                                        onClick={() =>
                                            sendMessagesToVscode({
                                                type: "invoke",
                                                commandName:
                                                    "assignStoryTextToPlotEvent",
                                                commandArguments: {
                                                    annotationCellId:
                                                        plotCellId,
                                                    nodeId: plotNode.nodeId,
                                                    ...storyTextSelected,
                                                },
                                            })
                                        }
                                    >
                                        <i className="codicon codicon-link" />
                                    </button>
                                    {passage !== null && (
                                        <button
                                            type="button"
                                            className="author-file-editor-story-annotation-passage-removed"
                                            title={DELETE_THE_STORY_TEXT}
                                            aria-label={DELETE_THE_STORY_TEXT}
                                            onClick={() =>
                                                sendMessagesToVscode({
                                                    type: "invoke",
                                                    commandName:
                                                        "removeStoryTextFromPlotEvent",
                                                    commandArguments: {
                                                        annotationCellId:
                                                            plotCellId,
                                                        nodeId: plotNode.nodeId,
                                                    },
                                                })
                                            }
                                        >
                                            <i className="codicon codicon-close" />
                                        </button>
                                    )}
                                </li>
                            </ul>
                        </ReactBootstrap.ListGroup.Item>
                    </ReactBootstrap.ListGroup>
                </ReactBootstrap.Card>
            </AuthorFileEditorCell.AuthorFileEditorCellState>
        </div>
    );
}
