import * as React from "react";
import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as CellZoomController from "../controllers/cell_zoom_controller";
import * as Highlight from "../markdown/Highlight";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as AuthorFileEditorStoryAnnotationShownInTheManuscript from "./AuthorFileEditorStoryAnnotationShownInTheManuscript";
import * as AuthorFileEditorSelectionFence from "../author_editor/AuthorFileEditorSelectionFence";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import type * as StoryWordRange from "authordoc/storydoc/cells/story_word_range";
import * as StoryAnnotationsIterator from "authordoc/iterators/story_annotations_iterator";
import * as StoryWordsIterator from "authordoc/iterators/story_words_iterator";
import type * as Storydoc from "authordoc/storydoc";
import "./StoryAnnotationCells.css";

const ASSIGN_THE_WORDS_SELECTED = "Assign the selected words to this concept";
const TAKE_THE_REFERENCE_OUT = "Take these words out of the concept";

interface AuthorFileEditorSalientConceptCellProps {
    cell: SalientConceptCell.SalientConceptCell;
    story: Storydoc.Document;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorSalientConceptCell({
    cell,
    story,
    sendMessagesToVscode,
}: AuthorFileEditorSalientConceptCellProps) {
    const {
        storyAnnotationsSelected,
        storyTextSelected,
        selectTheStoryAnnotation,
        selectThePassage,
    } = AuthorFileEditorSelectionFence.useAuthorFileEditorSelection();
    const conceptSelected =
        storyAnnotationsSelected[SalientConceptCell.SALIENT_CONCEPT] ??
        AuthorFileEditorSelectionFence.NO_STORY_ANNOTATION_SELECTED;
    const isShownInTheManuscript =
        conceptSelected.annotationCellId === cell.uniqueId;
    const referenceIdSelected = isShownInTheManuscript
        ? conceptSelected.passageId
        : null;
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();

    function zoomOnStoryText(
        storyWordRange: StoryWordRange.StoryWordRange,
    ): void {
        const storyWords = new StoryWordsIterator.StoryWordsIterator(story);
        const storyTextSpans = storyWords.spans(storyWordRange);
        const firstSpan = storyTextSpans[0] ?? null;
        if (firstSpan === null) {
            return;
        }
        CellZoomController.CellZoomController.zoomOnCellText(
            firstSpan.cellId,
            firstSpan.startCharacterOffsetInCell,
            firstSpan.endCharacterOffsetInCell,
        );
    }

    const referencesNewestFirst = React.useMemo(() => {
        const conceptsInTheStory =
            new StoryAnnotationsIterator.StoryAnnotationsIterator(
                story,
                SalientConceptCell.SALIENT_CONCEPT,
            );
        const conceptInTheStory = Array.from(conceptsInTheStory).find(
            (concept) => concept.annotationCellId === cell.uniqueId,
        );
        const references = conceptInTheStory?.passages ?? [];
        return [...references].reverse();
    }, [story, cell.uniqueId]);
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Title",
            said: cell.title,
            onSaid: (title) => {
                const retitled = new SalientConceptCell.SalientConceptCell(
                    title,
                    cell.references,
                    cell.description,
                    cell.getFolded(),
                    cell.uniqueId,
                );
                SendRuntimeCommands.replaceTheCell(
                    sendMessagesToVscode,
                    retitled,
                );
            },
        },
    ];

    function selectTheReference(referenceId: string): void {
        if (!isShownInTheManuscript) {
            selectTheStoryAnnotation(
                SalientConceptCell.SALIENT_CONCEPT,
                cell.uniqueId,
            );
        }
        selectThePassage(SalientConceptCell.SALIENT_CONCEPT, referenceId);
    }

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell
            actions={
                <AuthorFileEditorStoryAnnotationShownInTheManuscript.AuthorFileEditorStoryAnnotationShownInTheManuscript
                    cellKind={SalientConceptCell.SALIENT_CONCEPT}
                    annotationCellId={cell.uniqueId}
                    isShown={isShownInTheManuscript}
                />
            }
        >
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Salient concept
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
                        id={cell.uniqueId}
                        disabled={true}
                        markdown={cell.description}
                        onChanged={(description) =>
                            SendRuntimeCommands.sayTheAuthorTypedInTheCell(
                                sendMessagesToVscode,
                                cell.uniqueId,
                                description,
                            )
                        }
                    >
                        {findHighlights.map((findHighlight) => (
                            <Highlight.Highlight
                                key={`find:${findHighlight.at}:${findHighlight.end}`}
                                from={findHighlight.at}
                                to={findHighlight.end}
                                className={
                                    findHighlight.isCurrent
                                        ? "author-file-editor-find-match author-file-editor-find-match-current"
                                        : "author-file-editor-find-match"
                                }
                            />
                        ))}
                    </MarkdownEditor.MarkdownEditor>
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
                <AuthorFileEditorCell.AuthorFileEditorCellCard>
                    <div className="author-file-editor-story-annotation-passages-heading">
                        <h4>Examples</h4>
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
                                        "assignStoryTextToSalientConcept",
                                    commandArguments: {
                                        annotationCellId: cell.uniqueId,
                                        ...storyTextSelected,
                                    },
                                })
                            }
                        >
                            <i className="codicon codicon-add" />
                        </button>
                    </div>
                    {referencesNewestFirst.length === 0 ? (
                        <div className="author-file-editor-idle">
                            No words assigned yet
                        </div>
                    ) : (
                        <ul className="author-file-editor-story-annotation-passages">
                            {referencesNewestFirst.map((storyWordRange) => (
                                <li
                                    key={storyWordRange.passageId}
                                    className={
                                        storyWordRange.passageId ===
                                        referenceIdSelected
                                            ? "author-file-editor-story-annotation-passage author-file-editor-story-annotation-passage-selected"
                                            : "author-file-editor-story-annotation-passage"
                                    }
                                >
                                    <button
                                        type="button"
                                        className="author-file-editor-story-annotation-passage-shown"
                                        title={storyWordRange.coveredText}
                                        aria-pressed={
                                            storyWordRange.passageId ===
                                            referenceIdSelected
                                        }
                                        onClick={() => {
                                            selectTheReference(
                                                storyWordRange.passageId,
                                            );
                                            zoomOnStoryText(storyWordRange);
                                        }}
                                    >
                                        {storyWordRange.coveredText}
                                    </button>
                                    <button
                                        type="button"
                                        className="author-file-editor-story-annotation-passage-removed"
                                        title={TAKE_THE_REFERENCE_OUT}
                                        aria-label={TAKE_THE_REFERENCE_OUT}
                                        onClick={() =>
                                            sendMessagesToVscode({
                                                type: "invoke",
                                                commandName:
                                                    "removeReferenceFromSalientConcept",
                                                commandArguments: {
                                                    annotationCellId:
                                                        cell.uniqueId,
                                                    referenceId:
                                                        storyWordRange.passageId,
                                                },
                                            })
                                        }
                                    >
                                        <i className="codicon codicon-close" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: SalientConceptCell.SALIENT_CONCEPT,
    menuLabel: "Salient concept",
    insertMenuGroup: "primary",
});
