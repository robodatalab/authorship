import * as Storydoc from "authordoc/storydoc";
import type * as AboutCell from "authordoc/cells/about_cell";
import type * as BlurbCell from "authordoc/cells/blurb_cell";
import type * as Cell from "authordoc/cells/cell";
import type * as CellVisitor from "authordoc/cells/cell_visitor";
import * as ChapterCell from "authordoc/cells/chapter_cell";
import type * as CharacterCell from "authordoc/cells/character_cell";
import type * as DisclaimerCell from "authordoc/cells/disclaimer_cell";
import type * as DividerCell from "authordoc/cells/divider_cell";
import type * as ImageCell from "authordoc/cells/image_cell";
import * as MarkdownCell from "authordoc/cells/markdown_cell";
import type * as NoteCell from "authordoc/cells/note_cell";
import * as PartCell from "authordoc/cells/part_cell";
import type * as PlaceCell from "authordoc/cells/place_cell";
import type * as PlotCell from "authordoc/cells/plot_cell";
import type * as RecapCell from "authordoc/cells/recap_cell";
import type * as SalientConceptCell from "authordoc/cells/salient_concept_cell";
import type * as TableOfContentsCell from "authordoc/cells/table_of_contents_cell";
import * as TitlePageCell from "authordoc/cells/title_page_cell";
import type * as UnknownCell from "authordoc/cells/unknown_cell";

const TITLE_PAGE_HEADING = "#";
const PART_HEADING = "##";
const CHAPTER_HEADING = "###";

const MARKDOWN_HEADING = /^(#{1,3})\s+(.*)$/;

const UNTITLED = "Untitled";

function insideAnHtmlComment(prose: string): string {
    return `<!--\n${prose.replace(/-->/g, "--&gt;")}\n-->`;
}

// TODO: authordoc is sunsetting its cell visitors, so this class will need to
// be refactored into a different construct.
class ManuscriptMarkdown implements CellVisitor.CellVisitor<string[]> {
    visitMarkdown(cell: MarkdownCell.MarkdownCell): string[] {
        return cell.source ? [cell.source] : [];
    }

    visitChapter(cell: ChapterCell.ChapterCell): string[] {
        return [`${CHAPTER_HEADING} ${cell.title || UNTITLED}`];
    }

    visitPart(cell: PartCell.PartCell): string[] {
        return [`${PART_HEADING} ${cell.title || UNTITLED}`];
    }

    visitTitlePage(cell: TitlePageCell.TitlePageCell): string[] {
        const lines = [`${TITLE_PAGE_HEADING} ${cell.title || UNTITLED}`];
        if (cell.subtitle) {
            lines.push(`*${cell.subtitle}*`);
        }
        const credits = [
            cell.author,
            cell.publisher,
            cell.date,
            cell.version,
            cell.isbn,
        ].filter(Boolean);
        if (credits.length > 0) {
            lines.push(credits.join(" · "));
        }
        return lines;
    }

    visitImage(cell: ImageCell.ImageCell): string[] {
        return cell.src ? [`![](${cell.src})`] : [];
    }

    visitTableOfContents(
        cell: TableOfContentsCell.TableOfContentsCell,
    ): string[] {
        return cell.source ? [cell.source] : [];
    }

    visitDisclaimer(cell: DisclaimerCell.DisclaimerCell): string[] {
        const lines: string[] = [];
        if (cell.title) {
            lines.push(`${CHAPTER_HEADING} ${cell.title}`);
        }
        if (cell.source) {
            lines.push(cell.source);
        }
        return lines;
    }

    visitAbout(cell: AboutCell.AboutCell): string[] {
        const authorLinks: [string, string][] = [
            ["Books on Amazon", cell.kdp],
            ["Website", cell.website],
            ["Substack", cell.substack],
        ];
        const links = authorLinks
            .filter(([, link]) => link)
            .map(([label, link]) => `[${label}](${link})`);
        const lines: string[] = [];
        if (links.length > 0) {
            lines.push(links.join(" · "));
        }
        if (cell.source) {
            lines.push(cell.source);
        }
        return lines.length > 0
            ? [`${CHAPTER_HEADING} About the Author`, ...lines]
            : [];
    }

    visitNote(cell: NoteCell.NoteCell): string[] {
        return cell.source ? [insideAnHtmlComment(cell.source)] : [];
    }

    visitUnknown(cell: UnknownCell.UnknownCell): string[] {
        return cell.source ? [cell.source] : [];
    }

    visitDivider(_cell: DividerCell.DividerCell): string[] {
        return [];
    }

    visitBlurb(_cell: BlurbCell.BlurbCell): string[] {
        return [];
    }

    visitRecap(_cell: RecapCell.RecapCell): string[] {
        return [];
    }

    visitSalientConcept(
        _cell: SalientConceptCell.SalientConceptCell,
    ): string[] {
        return [];
    }

    visitPlot(_cell: PlotCell.PlotCell): string[] {
        return [];
    }

    visitCharacter(_cell: CharacterCell.CharacterCell): string[] {
        return [];
    }

    visitPlace(_cell: PlaceCell.PlaceCell): string[] {
        return [];
    }
}

export function toMarkdown(cells: readonly Cell.Cell[]): string {
    const manuscriptMarkdown = new ManuscriptMarkdown();
    const manuscript = cells.flatMap((cell) => cell.accept(manuscriptMarkdown));
    return manuscript.join("\n\n") + (manuscript.length > 0 ? "\n" : "");
}

export function fromMarkdown(markdown: string): string {
    const cells = cellsReadFromMarkdown(markdown);
    const document = Storydoc.Document.fromCells(cells);
    return document.text;
}

function cellsReadFromMarkdown(markdown: string): Cell.Cell[] {
    const cells: Cell.Cell[] = [];
    let proseSinceTheLastHeading: string[] = [];

    const closeTheProseCell = (): void => {
        const prose = proseSinceTheLastHeading.join("\n").trim();
        if (prose) {
            cells.push(new MarkdownCell.MarkdownCell(prose));
        }
        proseSinceTheLastHeading = [];
    };

    for (const line of markdown.split("\n")) {
        const heading = MARKDOWN_HEADING.exec(line.trim());
        if (!heading) {
            proseSinceTheLastHeading.push(line);
            continue;
        }
        const [, hashes, headingText] = heading;
        const title = headingText.trim();
        closeTheProseCell();
        switch (hashes) {
            case TITLE_PAGE_HEADING:
                cells.push(new TitlePageCell.TitlePageCell(title));
                break;
            case PART_HEADING:
                cells.push(new PartCell.PartCell(title));
                break;
            default:
                cells.push(new ChapterCell.ChapterCell(title));
        }
    }
    closeTheProseCell();
    return cells;
}
