import type * as React from "react";
import * as ReactBootstrap from "react-bootstrap";
import * as SendRuntimeCommands from "../../../vscode_runtime/runtime_commands/send_runtime_commands";

const REVIEW_THE_SUGGESTION = "reviewTheSuggestion";

interface AuthorFileEditorSuggestionProps {
    cellId: string;
    sendMessagesToVscode: SendRuntimeCommands.SendMessagesToVscode;
    children: React.ReactNode;
}

export function CellSuggestionReviewMenu({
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
        <ReactBootstrap.Card
            border="warning"
            className="my-1"
            data-suggestion-id={cellId}
        >
            <ReactBootstrap.Card.Header className="text-bg-warning py-0">
                Suggested change
            </ReactBootstrap.Card.Header>
            <ReactBootstrap.Card.Body className="p-0">
                {children}
            </ReactBootstrap.Card.Body>
            <ReactBootstrap.Card.Footer className="text-bg-warning text-end p-0">
                <ReactBootstrap.ButtonGroup size="sm">
                    <ReactBootstrap.Button
                        variant="warning"
                        title="Take up the suggestion"
                        aria-label="Accept the suggestion"
                        onClick={() => reviewTheSuggestion("accept")}
                    >
                        <i className="codicon codicon-check" />
                    </ReactBootstrap.Button>
                    <ReactBootstrap.Button
                        variant="warning"
                        title="Drop the suggestion"
                        aria-label="Reject the suggestion"
                        onClick={() => reviewTheSuggestion("reject")}
                    >
                        <i className="codicon codicon-close" />
                    </ReactBootstrap.Button>
                </ReactBootstrap.ButtonGroup>
            </ReactBootstrap.Card.Footer>
        </ReactBootstrap.Card>
    );
}
