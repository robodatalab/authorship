import type * as Cell from "authordoc/storydoc/cell";
import * as Storydoc from "authordoc/storydoc";

export type SendMessagesToVscode = (message: unknown) => void;

export function sayTheAuthorTypedInTheCell(
    sendMessagesToVscode: SendMessagesToVscode,
    cellId: string,
    markdown: string,
): void {
    sendMessagesToVscode({ type: "typed", cellId, markdown });
}

export function invokeAuthorDocumentCommand(
    sendMessagesToVscode: SendMessagesToVscode,
    commandName: string,
    commandArguments: Record<string, unknown>,
): void {
    sendMessagesToVscode({ type: "invoke", commandName, commandArguments });
}

export function replaceTheCell(
    sendMessagesToVscode: SendMessagesToVscode,
    cell: Cell.Cell,
): void {
    const written = Storydoc.Document.fromCells([cell]);
    invokeAuthorDocumentCommand(sendMessagesToVscode, "replaceCell", {
        cell: written.text,
    });
}
