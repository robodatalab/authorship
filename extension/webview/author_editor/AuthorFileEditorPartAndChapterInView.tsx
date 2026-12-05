import type * as Cell from "authordoc/storydoc/cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as StorySections from "authordoc/story_sections";
import "./AuthorFileEditorPartAndChapterInView.css";

interface AuthorFileEditorPartAndChapterInViewProps {
    cells: Cell.Cell[];
    cellIdInView?: string;
    wordsInTheDocument?: number;
}

const UNTITLED = "Untitled";

interface PartAndChapter {
    partTitle: string;
    chapterTitle: string;
}

function partAndChapterAt(
    cells: Cell.Cell[],
    cellIdInView: string | undefined,
): PartAndChapter {
    const sections = StorySections.cellsBySection(cells);
    const standing = cellIdInView
        ? StorySections.findSectionLocation(sections, cellIdInView)
        : undefined;
    if (!standing) {
        return { partTitle: "", chapterTitle: "" };
    }
    const cellsItStandsIn = [...standing.ancestors, standing.section].map(
        (section) => section.cell,
    );
    const part = cellsItStandsIn.find((cell) => cell instanceof PartCell.PartCell);
    const chapter = cellsItStandsIn.find(
        (cell) => cell instanceof ChapterCell.ChapterCell,
    );
    return {
        partTitle: part ? part.title || UNTITLED : "",
        chapterTitle: chapter ? chapter.title || UNTITLED : "",
    };
}

export function AuthorFileEditorPartAndChapterInView({
    cells,
    cellIdInView,
    wordsInTheDocument = 0,
}: AuthorFileEditorPartAndChapterInViewProps) {
    const { partTitle, chapterTitle } = partAndChapterAt(cells, cellIdInView);
    const said = [partTitle, chapterTitle].filter(Boolean);

    return (
        <div className="author-file-editor-part-and-chapter-in-view">
            {said.length > 0 && (
                <span className="author-file-editor-part-and-chapter-said">
                    {said.join(" / ")}
                </span>
            )}
            <span className="author-file-editor-words-in-the-document">
                {wordsInTheDocument.toLocaleString()} words
            </span>
        </div>
    );
}
