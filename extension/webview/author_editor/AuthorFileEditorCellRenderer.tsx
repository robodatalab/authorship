import type * as React from "react";
import type * as SendRuntimeCommands from "../../vscode_runtime/runtime_commands/send_runtime_commands";
import type * as Cell from "authordoc/storydoc/cell";
import * as AboutCell from "authordoc/storydoc/cells/about_cell";
import * as BlurbCell from "authordoc/storydoc/cells/blurb_cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as CharacterCell from "authordoc/storydoc/cells/character_cell";
import * as DisclaimerCell from "authordoc/storydoc/cells/disclaimer_cell";
import * as DividerCell from "authordoc/storydoc/cells/divider_cell";
import * as ImageCell from "authordoc/storydoc/cells/image_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as NoteCell from "authordoc/storydoc/cells/note_cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as PlaceCell from "authordoc/storydoc/cells/place_cell";
import * as PlotCell from "authordoc/storydoc/cells/plot_cell";
import * as RecapCell from "authordoc/storydoc/cells/recap_cell";
import * as SalientConceptCell from "authordoc/storydoc/cells/salient_concept_cell";
import * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";
import * as TitlePageCell from "authordoc/storydoc/cells/title_page_cell";
import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileEditorCanvas from "./author_file_editor_canvas/AuthorFileEditorCanvas";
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

export class AuthorFileEditorCellRenderer
    implements AuthorFileEditorCanvas.CellRenderer
{
    constructor(
        private readonly sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode,
        private readonly story: Storydoc.Document,
    ) {}

    render(cell: Cell.Cell): React.ReactNode {
        if (cell instanceof MarkdownCell.MarkdownCell) {
            return (
                <AuthorFileEditorMarkdownCell.AuthorFileEditorMarkdownCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof ChapterCell.ChapterCell) {
            return (
                <AuthorFileEditorChapterCell.AuthorFileEditorChapterCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof PartCell.PartCell) {
            return (
                <AuthorFileEditorPartCell.AuthorFileEditorPartCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof DividerCell.DividerCell) {
            return <AuthorFileEditorDividerCell.AuthorFileEditorDividerCell />;
        }
        if (cell instanceof TitlePageCell.TitlePageCell) {
            return (
                <AuthorFileEditorTitlePageCell.AuthorFileEditorTitlePageCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof ImageCell.ImageCell) {
            return (
                <AuthorFileEditorImageCell.AuthorFileEditorImageCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof TableOfContentsCell.TableOfContentsCell) {
            return (
                <AuthorFileEditorTableOfContentsCell.AuthorFileEditorTableOfContentsCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof DisclaimerCell.DisclaimerCell) {
            return (
                <AuthorFileEditorDisclaimerCell.AuthorFileEditorDisclaimerCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof AboutCell.AboutCell) {
            return (
                <AuthorFileEditorAboutCell.AuthorFileEditorAboutCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof BlurbCell.BlurbCell) {
            return (
                <AuthorFileEditorBlurbCell.AuthorFileEditorBlurbCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof NoteCell.NoteCell) {
            return (
                <AuthorFileEditorNoteCell.AuthorFileEditorNoteCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof RecapCell.RecapCell) {
            return (
                <AuthorFileEditorRecapCell.AuthorFileEditorRecapCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof SalientConceptCell.SalientConceptCell) {
            return (
                <AuthorFileEditorSalientConceptCell.AuthorFileEditorSalientConceptCell
                    cell={cell}
                    story={this.story}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof PlotCell.PlotCell) {
            return (
                <AuthorFileEditorPlotCell.AuthorFileEditorPlotCell
                    cell={cell}
                    story={this.story}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof CharacterCell.CharacterCell) {
            return (
                <AuthorFileEditorCharacterCell.AuthorFileEditorCharacterCell
                    cell={cell}
                    story={this.story}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        if (cell instanceof PlaceCell.PlaceCell) {
            return (
                <AuthorFileEditorPlaceCell.AuthorFileEditorPlaceCell
                    cell={cell}
                    sendMessagesToVscode={this.sendMessagesToVscode}
                />
            );
        }
        return null;
    }
}
