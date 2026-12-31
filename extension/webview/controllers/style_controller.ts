import * as MarkdownCell from "authordoc/storydoc/cells/markdown_cell";
import * as FunctionCalls from "../../messaging/function_calls";
import * as FixStyle from "../../vscode_runtime/runtime_commands/fix_style";
import type * as RenderedDocument from "./document/rendered_document";

export class StyleController {
    private static readonly instance = new StyleController();

    static getInstance(): StyleController {
        return StyleController.instance;
    }

    async fixStyle(story: RenderedDocument.RenderedDocument): Promise<void> {
        const documentUri = document.body.dataset.documentUri!;
        const styleFix = new StyleFix(story);
        await FunctionCalls.call(
            FixStyle.startStyleFix,
            documentUri,
            story.story,
            styleFix.name,
        );
    }
}

export class StyleFix {
    readonly name = crypto.randomUUID();
    private readonly registration = FunctionCalls.addRef(this, this.name);

    constructor(private readonly story: RenderedDocument.RenderedDocument) {}

    applyCorrections(corrected: FixStyle.CorrectedSection[]): void {
        for (const { cellId, source } of corrected) {
            const cell = this.story.story.cellWithId(cellId);
            if (
                cell instanceof MarkdownCell.MarkdownCell &&
                cell.markdownText !== source
            ) {
                cell.setMarkdownText(source);
            }
        }
        this.story.sendChange();
    }

    finish(corrected: FixStyle.CorrectedSection[]): void {
        this.applyCorrections(corrected);
        this.registration.dispose();
    }
}
