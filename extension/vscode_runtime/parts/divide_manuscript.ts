// Putting a story's parts on disk: the folder beside it, one file per part, and
// nothing left over from a division that made more of them.
//
// The whole of the work is here and in manuscript_parts.ts. Cutting a story
// where its own Dividers stand is bookkeeping — it asks nothing of a model, so it never leaves
// the editor.

import * as vscode from "vscode";

import * as ManuscriptParts from "./manuscript_parts";
import * as Storydoc from "authordoc/storydoc";
import type * as Cell from "authordoc/storydoc/cell";

/** What a division came to. */
export interface DividedManuscript {
    partsFolder: vscode.Uri;
    partFilesWritten: number;
}

/**
 * Cut the story into `parts/` beside the document it came from.
 *
 * The cells are handed in rather than a file being read back, and the parts go
 * out in the same format they came in. A part is a story document like any
 * other, so exporting one to an EPUB is the export that already exists rather
 * than a second way of building a book.
 *
 * There is nothing to ask the author: the cuts fall where they put the Dividers,
 * and a story with none divides into nothing.
 */

export async function divideManuscript(
    document: vscode.Uri,
    cells: readonly Cell.Cell[],
): Promise<DividedManuscript> {
    const parts = ManuscriptParts.intoParts(cells);
    const partsFolder = vscode.Uri.joinPath(
        document,
        "..",
        ManuscriptParts.PARTS_FOLDER,
    );
    if (parts.length === 0) {
        return { partsFolder, partFilesWritten: 0 };
    }

    const partBoilerplate = ManuscriptParts.partBoilerplateOf(cells);
    await vscode.workspace.fs.createDirectory(partsFolder);
    await clearParts(partsFolder);

    // Sequentially, so a folder half-written by two divisions racing is not a
    // state anyone has to reason about.
    for (const [index, part] of parts.entries()) {
        const number = index + 1;
        const partFileNameOnDisk = ManuscriptParts.partFileName(number);
        const partFile = vscode.Uri.joinPath(partsFolder, partFileNameOnDisk);
        const cellsOfThePart = ManuscriptParts.partCells(
            partBoilerplate,
            number,
            part,
        );
        const documentOfThePart = Storydoc.Document.fromCells(cellsOfThePart);
        const textOfThePart = documentOfThePart.text;
        const bytesOfThePart = new TextEncoder().encode(textOfThePart);
        await vscode.workspace.fs.writeFile(partFile, bytesOfThePart);
    }

    return { partsFolder, partFilesWritten: parts.length };
}

/** Take out what an earlier division left, and only that — whatever else is in
 *  the folder was put there by someone else. */
async function clearParts(folder: vscode.Uri): Promise<void> {
    const entries = await vscode.workspace.fs.readDirectory(folder);
    for (const [name, type] of entries) {
        if (
            type === vscode.FileType.File &&
            ManuscriptParts.partNumber(name) !== null
        ) {
            await vscode.workspace.fs.delete(vscode.Uri.joinPath(folder, name));
        }
    }
}
