import * as AuthorFileEditorCell from "../author_editor/AuthorFileEditorCell";
import * as AuthorFileEditorCellFields from "../author_editor/AuthorFileEditorCellFields";
import * as Highlight from "../markdown/Highlight";
import * as MarkdownEditor from "../markdown/MarkdownEditor";
import * as AuthorDocumentCellTypes from "../../vscode_runtime/runtime_commands/author_document_cell_types";
import * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import * as AuthorFileEditorCellReferences from "./AuthorFileEditorCellReferences";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as SalientConceptsIterator from "authordoc/iterators/salient_concepts_iterator";
import type * as Storydoc from "authordoc/storydoc";

const CHARACTER_CONCEPTS_WORDING: AuthorFileEditorCellReferences.AuthorFileEditorCellReferencesWording =
    {
        heading: "Concepts",
        referenceOne: "Have this character support a salient concept",
        stopReferencing: "Stop having this character support this concept",
        noneReferenced: "Supports no concepts yet",
        untitled: "Untitled concept",
    };

interface AuthorFileEditorCharacterCellProps {
    cell: CharacterCell.CharacterCell;
    story: Storydoc.Document;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
}

export function AuthorFileEditorCharacterCell({
    cell,
    story,
    sendMessagesToVscode,
}: AuthorFileEditorCharacterCellProps) {
    const findHighlights =
        AuthorFileEditorCell.useAuthorFileEditorCellFindHighlights();
    const conceptsSupported = cell.concepts(story);
    const conceptIdsSupported = conceptsSupported.map(
        (concept) => concept.uniqueId,
    );
    const conceptsInTheStory =
        new SalientConceptsIterator.SalientConceptsIterator(story);
    const conceptsToChoose = [...conceptsInTheStory].filter(
        (concept) => !conceptIdsSupported.includes(concept.uniqueId),
    );
    const fields: AuthorFileEditorCellFields.AuthorFileEditorCellField[] = [
        {
            label: "Name",
            said: cell.title,
            onSaid: (title) => {
                const renamed = new CharacterCell.CharacterCell(
                    title,
                    cell.backstory,
                    cell.getFolded(),
                    cell.uniqueId,
                    cell.conceptIds,
                );
                SendRuntimeCommands.replaceTheCell(
                    sendMessagesToVscode,
                    renamed,
                );
            },
        },
    ];

    return (
        <AuthorFileEditorCell.AuthorFileEditorCell>
            <AuthorFileEditorCell.AuthorFileEditorCellHeader>
                Character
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
                        markdown={cell.backstory}
                        onChanged={(backstory) =>
                            SendRuntimeCommands.sayTheAuthorTypedInTheCell(
                                sendMessagesToVscode,
                                cell.uniqueId,
                                backstory,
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
                    <AuthorFileEditorCellReferences.AuthorFileEditorCellReferences
                        className="author-file-editor-character-concepts"
                        referencedCells={conceptsSupported}
                        cellsToChoose={conceptsToChoose}
                        wording={CHARACTER_CONCEPTS_WORDING}
                        onReferenced={(conceptCellId) =>
                            sendMessagesToVscode({
                                type: "invoke",
                                commandName: "addConceptToCharacter",
                                commandArguments: {
                                    characterCellId: cell.uniqueId,
                                    conceptCellId,
                                },
                            })
                        }
                        onStoppedReferencing={(conceptCellId) =>
                            sendMessagesToVscode({
                                type: "invoke",
                                commandName: "removeConceptFromCharacter",
                                commandArguments: {
                                    characterCellId: cell.uniqueId,
                                    conceptCellId,
                                },
                            })
                        }
                    />
                </AuthorFileEditorCell.AuthorFileEditorCellCard>
            </AuthorFileEditorCell.AuthorFileEditorCellBody>
            <AuthorFileEditorCell.AuthorFileEditorCellFooter></AuthorFileEditorCell.AuthorFileEditorCellFooter>
        </AuthorFileEditorCell.AuthorFileEditorCell>
    );
}

AuthorDocumentCellTypes.registerAuthorDocumentCellType({
    cellKind: CharacterCell.CHARACTER,
    menuLabel: "Character",
    insertMenuGroup: "primary",
});
