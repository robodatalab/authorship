import * as Storydoc from "authordoc/storydoc";
import * as AboutCell from "authordoc/storydoc/cells/about_cell";
import type * as Cell from "authordoc/storydoc/cell";
import * as ChapterCell from "authordoc/storydoc/cells/chapter_cell";
import * as DisclaimerCell from "authordoc/storydoc/cells/disclaimer_cell";
import * as ImageCell from "authordoc/storydoc/cells/image_cell";
import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as NoteCell from "authordoc/storydoc/cells/note_cell";
import * as PartCell from "authordoc/storydoc/cells/part_cell";
import * as TableOfContentsCell from "authordoc/storydoc/cells/table_of_contents_cell";
import * as TitlePageCell from "authordoc/storydoc/cells/title_page_cell";
import * as UnknownCell from "authordoc/storydoc/cells/unknown_cell";

const TITLE_PAGE_HEADING = "#";
const PART_HEADING = "##";
const CHAPTER_HEADING = "###";

const MARKDOWN_HEADING = /^(#{1,3})\s+(.*)$/;

const UNTITLED = "Untitled";

function insideAnHtmlComment(prose: string): string {
    return `<!--\n${prose.replace(/-->/g, "--&gt;")}\n-->`;
}

function titlePageMarkdown(cell: TitlePageCell.TitlePageCell): string[] {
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

function disclaimerMarkdown(cell: DisclaimerCell.DisclaimerCell): string[] {
    const lines: string[] = [];
    if (cell.title) {
        lines.push(`${CHAPTER_HEADING} ${cell.title}`);
    }
    if (cell.disclaimerText) {
        lines.push(cell.disclaimerText);
    }
    return lines;
}

function aboutMarkdown(cell: AboutCell.AboutCell): string[] {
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
    if (cell.authorsBio) {
        lines.push(cell.authorsBio);
    }
    return lines.length > 0
        ? [`${CHAPTER_HEADING} About the Author`, ...lines]
        : [];
}

function manuscriptMarkdown(cell: Cell.Cell): string[] {
    if (cell instanceof MarkdownCell.MarkdownCell) {
        return cell.markdownText ? [cell.markdownText] : [];
    }
    if (cell instanceof ChapterCell.ChapterCell) {
        return [`${CHAPTER_HEADING} ${cell.title || UNTITLED}`];
    }
    if (cell instanceof PartCell.PartCell) {
        return [`${PART_HEADING} ${cell.title || UNTITLED}`];
    }
    if (cell instanceof TitlePageCell.TitlePageCell) {
        return titlePageMarkdown(cell);
    }
    if (cell instanceof ImageCell.ImageCell) {
        return cell.src ? [`![](${cell.src})`] : [];
    }
    if (cell instanceof TableOfContentsCell.TableOfContentsCell) {
        return cell.tableOfContentsText ? [cell.tableOfContentsText] : [];
    }
    if (cell instanceof DisclaimerCell.DisclaimerCell) {
        return disclaimerMarkdown(cell);
    }
    if (cell instanceof AboutCell.AboutCell) {
        return aboutMarkdown(cell);
    }
    if (cell instanceof NoteCell.NoteCell) {
        return cell.noteText ? [insideAnHtmlComment(cell.noteText)] : [];
    }
    if (cell instanceof UnknownCell.UnknownCell) {
        return cell.bodyText ? [cell.bodyText] : [];
    }
    return [];
}

export function toMarkdown(cells: readonly Cell.Cell[]): string {
    const manuscript = cells.flatMap((cell) => manuscriptMarkdown(cell));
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
