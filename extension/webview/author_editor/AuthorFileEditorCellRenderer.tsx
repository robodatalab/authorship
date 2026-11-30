import type { ReactNode } from "react";
import type { SendMessagesToVscode } from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import type { AboutCell } from "authordoc/cells/about_cell";
import type { BlurbCell } from "authordoc/cells/blurb_cell";
import type { CellVisitor } from "authordoc/cells/cell_visitor";
import type { ChapterCell } from "authordoc/cells/chapter_cell";
import type { CharacterCell } from "authordoc/cells/character_cell";
import type { DisclaimerCell } from "authordoc/cells/disclaimer_cell";
import type { DividerCell } from "authordoc/cells/divider_cell";
import type { ImageCell } from "authordoc/cells/image_cell";
import type { MarkdownCell } from "authordoc/cells/markdown_cell";
import type { NoteCell } from "authordoc/cells/note_cell";
import type { PartCell } from "authordoc/cells/part_cell";
import type { PlaceCell } from "authordoc/cells/place_cell";
import type { PlotCell } from "authordoc/cells/plot_cell";
import type { RecapCell } from "authordoc/cells/recap_cell";
import type { SalientConceptCell } from "authordoc/cells/salient_concept_cell";
import type { TableOfContentsCell } from "authordoc/cells/table_of_contents_cell";
import type { TitlePageCell } from "authordoc/cells/title_page_cell";
import type { UnknownCell } from "authordoc/cells/unknown_cell";
import type { Document } from "authordoc/storydoc";
import { AuthorFileEditorAboutCell } from "../cell_types/AuthorFileEditorAboutCell";
import { AuthorFileEditorBlurbCell } from "../cell_types/AuthorFileEditorBlurbCell";
import { AuthorFileEditorChapterCell } from "../cell_types/AuthorFileEditorChapterCell";
import { AuthorFileEditorCharacterCell } from "../cell_types/AuthorFileEditorCharacterCell";
import { AuthorFileEditorDisclaimerCell } from "../cell_types/AuthorFileEditorDisclaimerCell";
import { AuthorFileEditorDividerCell } from "../cell_types/AuthorFileEditorDividerCell";
import { AuthorFileEditorImageCell } from "../cell_types/AuthorFileEditorImageCell";
import { AuthorFileEditorMarkdownCell } from "../cell_types/AuthorFileEditorMarkdownCell";
import { AuthorFileEditorNoteCell } from "../cell_types/AuthorFileEditorNoteCell";
import { AuthorFileEditorPartCell } from "../cell_types/AuthorFileEditorPartCell";
import { AuthorFileEditorPlaceCell } from "../cell_types/AuthorFileEditorPlaceCell";
import { AuthorFileEditorPlotCell } from "../cell_types/AuthorFileEditorPlotCell";
import { AuthorFileEditorRecapCell } from "../cell_types/AuthorFileEditorRecapCell";
import { AuthorFileEditorSalientConceptCell } from "../cell_types/AuthorFileEditorSalientConceptCell";
import { AuthorFileEditorTableOfContentsCell } from "../cell_types/AuthorFileEditorTableOfContentsCell";
import { AuthorFileEditorTitlePageCell } from "../cell_types/AuthorFileEditorTitlePageCell";

export class AuthorFileEditorCellRenderer implements CellVisitor<ReactNode> {
    constructor(
        private readonly sendMessagesToVscode: SendMessagesToVscode,
        private readonly story: Document,
    ) {}

    visitMarkdown(cell: MarkdownCell): ReactNode {
        return (
            <AuthorFileEditorMarkdownCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitChapter(cell: ChapterCell): ReactNode {
        return (
            <AuthorFileEditorChapterCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitPart(cell: PartCell): ReactNode {
        return (
            <AuthorFileEditorPartCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitDivider(_cell: DividerCell): ReactNode {
        return <AuthorFileEditorDividerCell />;
    }

    visitTitlePage(cell: TitlePageCell): ReactNode {
        return (
            <AuthorFileEditorTitlePageCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitImage(cell: ImageCell): ReactNode {
        return (
            <AuthorFileEditorImageCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitTableOfContents(cell: TableOfContentsCell): ReactNode {
        return (
            <AuthorFileEditorTableOfContentsCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitDisclaimer(cell: DisclaimerCell): ReactNode {
        return (
            <AuthorFileEditorDisclaimerCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitAbout(cell: AboutCell): ReactNode {
        return (
            <AuthorFileEditorAboutCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitBlurb(cell: BlurbCell): ReactNode {
        return (
            <AuthorFileEditorBlurbCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitNote(cell: NoteCell): ReactNode {
        return (
            <AuthorFileEditorNoteCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitRecap(cell: RecapCell): ReactNode {
        return (
            <AuthorFileEditorRecapCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitSalientConcept(cell: SalientConceptCell): ReactNode {
        return (
            <AuthorFileEditorSalientConceptCell
                cell={cell}
                story={this.story}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitPlot(cell: PlotCell): ReactNode {
        return (
            <AuthorFileEditorPlotCell
                cell={cell}
                story={this.story}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitCharacter(cell: CharacterCell): ReactNode {
        return (
            <AuthorFileEditorCharacterCell
                cell={cell}
                story={this.story}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitPlace(cell: PlaceCell): ReactNode {
        return (
            <AuthorFileEditorPlaceCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitUnknown(_cell: UnknownCell): ReactNode {
        return null;
    }
}
