import type * as React from "react";
import * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";

const REVIEW_THE_SUGGESTION = "reviewTheSuggestion";

interface AuthorFileEditorSuggestionProps {
    cellId: string;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
    children: React.ReactNode;
}

export function AuthorFileEditorSuggestion({
    cellId,
    sendMessagesToVscode,
    children,
}: AuthorFileEditorSuggestionProps) {
    function reviewTheSuggestion(verdict: string): void {
        SendRuntimeCommands.invokeAuthorDocumentCommand(
            sendMessagesToVscode,
            REVIEW_THE_SUGGESTION,
            { cellId, verdict },
        );
    }

    return (
        <div
            className="author-file-editor-suggestion"
            data-suggestion-id={cellId}
        >
            <div className="author-file-editor-suggestion-heading">
                <span className="author-file-editor-suggestion-says">
                    Suggested change
                </span>
            </div>
            <div className="author-file-editor-suggestion-proposed">
                {children}
            </div>
            <div className="author-file-editor-suggestion-footer">
                <button
                    type="button"
                    className="author-file-editor-suggestion-accept"
                    title="Take up the suggestion"
                    aria-label="Accept the suggestion"
                    onClick={() => reviewTheSuggestion("accept")}
                >
                    <i className="codicon codicon-check" />
                </button>
                <button
                    type="button"
                    className="author-file-editor-suggestion-reject"
                    title="Drop the suggestion"
                    aria-label="Reject the suggestion"
                    onClick={() => reviewTheSuggestion("reject")}
                >
                    <i className="codicon codicon-close" />
                </button>
            </div>
        </div>
    );
}
