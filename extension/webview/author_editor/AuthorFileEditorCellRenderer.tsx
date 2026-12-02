import type * as React from "react";
import type * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as AboutCell from "authordoc/cells/about_cell";
import type * as BlurbCell from "authordoc/cells/blurb_cell";
import type * as CellVisitor from "authordoc/cells/cell_visitor";
import type * as ChapterCell from "authordoc/cells/chapter_cell";
import type * as CharacterCell from "authordoc/cells/character_cell";
import type * as DisclaimerCell from "authordoc/cells/disclaimer_cell";
import type * as DividerCell from "authordoc/cells/divider_cell";
import type * as ImageCell from "authordoc/cells/image_cell";
import type * as MarkdownCell from "authordoc/cells/markdown_cell";
import type * as NoteCell from "authordoc/cells/note_cell";
import type * as PartCell from "authordoc/cells/part_cell";
import type * as PlaceCell from "authordoc/cells/place_cell";
import type * as PlotCell from "authordoc/cells/plot_cell";
import type * as RecapCell from "authordoc/cells/recap_cell";
import type * as SalientConceptCell from "authordoc/cells/salient_concept_cell";
import type * as TableOfContentsCell from "authordoc/cells/table_of_contents_cell";
import type * as TitlePageCell from "authordoc/cells/title_page_cell";
import type * as UnknownCell from "authordoc/cells/unknown_cell";
import type * as Storydoc from "authordoc/storydoc";
import * as AuthorFileEditorAboutCell from "../cell_types/AuthorFileEditorAboutCell";
import * as AuthorFileEditorBlurbCell from "../cell_types/AuthorFileEditorBlurbCell";
import * as AuthorFileEditorChapterCell from "../cell_types/AuthorFileEditorChapterCell";
import * as AuthorFileEditorCharacterCell from "../cell_types/AuthorFileEditorCharacterCell";
import * as AuthorFileEditorDisclaimerCell from "../cell_types/AuthorFileEditorDisclaimerCell";
import * as AuthorFileEditorDividerCell from "../cell_types/AuthorFileEditorDividerCell";
import * as AuthorFileEditorImageCell from "../cell_types/AuthorFileEditorImageCell";
import * as AuthorFileEditorMarkdownCell from "../cell_types/AuthorFileEditorMarkdownCell";
import * as AuthorFileEditorNoteCell from "../cell_types/AuthorFileEditorNoteCell";
import * as AuthorFileEditorPartCell from "../cell_types/AuthorFileEditorPartCell";
import * as AuthorFileEditorPlaceCell from "../cell_types/AuthorFileEditorPlaceCell";
import * as AuthorFileEditorPlotCell from "../cell_types/AuthorFileEditorPlotCell";
import * as AuthorFileEditorRecapCell from "../cell_types/AuthorFileEditorRecapCell";
import * as AuthorFileEditorSalientConceptCell from "../cell_types/AuthorFileEditorSalientConceptCell";
import * as AuthorFileEditorTableOfContentsCell from "../cell_types/AuthorFileEditorTableOfContentsCell";
import * as AuthorFileEditorTitlePageCell from "../cell_types/AuthorFileEditorTitlePageCell";

// TODO: authordoc is sunsetting its cell visitors, so this class will need to
// be refactored into a different construct.
export class AuthorFileEditorCellRenderer implements CellVisitor.CellVisitor<React.ReactNode> {
    constructor(
        private readonly sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode,
        private readonly story: Storydoc.Document,
    ) {}

    visitMarkdown(cell: MarkdownCell.MarkdownCell): React.ReactNode {
        return (
            <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitChapter(cell: ChapterCell.ChapterCell): React.ReactNode {
        return (
            <AuthorFileEditorChapterCell.AuthorFileEditorChapterCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitPart(cell: PartCell.PartCell): React.ReactNode {
        return (
            <AuthorFileEditorPartCell.AuthorFileEditorPartCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitDivider(_cell: DividerCell.DividerCell): React.ReactNode {
        return <AuthorFileEditorDividerCell.AuthorFileEditorDividerCell />;
    }

    visitTitlePage(cell: TitlePageCell.TitlePageCell): React.ReactNode {
        return (
            <AuthorFileEditorTitlePageCell.AuthorFileEditorTitlePageCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitImage(cell: ImageCell.ImageCell): React.ReactNode {
        return (
            <AuthorFileEditorImageCell.AuthorFileEditorImageCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitTableOfContents(
        cell: TableOfContentsCell.TableOfContentsCell,
    ): React.ReactNode {
        return (
            <AuthorFileEditorTableOfContentsCell.AuthorFileEditorTableOfContentsCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitDisclaimer(cell: DisclaimerCell.DisclaimerCell): React.ReactNode {
        return (
            <AuthorFileEditorDisclaimerCell.AuthorFileEditorDisclaimerCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitAbout(cell: AboutCell.AboutCell): React.ReactNode {
        return (
            <AuthorFileEditorAboutCell.AuthorFileEditorAboutCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitBlurb(cell: BlurbCell.BlurbCell): React.ReactNode {
        return (
            <AuthorFileEditorBlurbCell.AuthorFileEditorBlurbCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitNote(cell: NoteCell.NoteCell): React.ReactNode {
        return (
            <AuthorFileEditorNoteCell.AuthorFileEditorNoteCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitRecap(cell: RecapCell.RecapCell): React.ReactNode {
        return (
            <AuthorFileEditorRecapCell.AuthorFileEditorRecapCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitSalientConcept(
        cell: SalientConceptCell.SalientConceptCell,
    ): React.ReactNode {
        return (
            <AuthorFileEditorSalientConceptCell.AuthorFileEditorSalientConceptCell
                cell={cell}
                story={this.story}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitPlot(cell: PlotCell.PlotCell): React.ReactNode {
        return (
            <AuthorFileEditorPlotCell.AuthorFileEditorPlotCell
                cell={cell}
                story={this.story}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitCharacter(cell: CharacterCell.CharacterCell): React.ReactNode {
        return (
            <AuthorFileEditorCharacterCell.AuthorFileEditorCharacterCell
                cell={cell}
                story={this.story}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitPlace(cell: PlaceCell.PlaceCell): React.ReactNode {
        return (
            <AuthorFileEditorPlaceCell.AuthorFileEditorPlaceCell
                cell={cell}
                sendMessagesToVscode={this.sendMessagesToVscode}
            />
        );
    }

    visitUnknown(_cell: UnknownCell.UnknownCell): React.ReactNode {
        return null;
    }
}
