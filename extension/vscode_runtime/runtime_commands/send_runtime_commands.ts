import type { Cell } from "authordoc/cells/cell";
import { Document } from "authordoc/storydoc";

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
    cell: Cell,
): void {
    const written = Document.fromCells([cell]);
    invokeAuthorDocumentCommand(sendMessagesToVscode, "replaceCell", {
        cell: written.text,
    });
}
