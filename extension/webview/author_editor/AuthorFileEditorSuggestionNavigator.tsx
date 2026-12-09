import * as ReactBootstrap from "react-bootstrap";

interface AuthorFileEditorSuggestionNavigatorProps {
    suggestionsLeft: number;
    goToThePreviousSuggestion: () => void;
    goToTheNextSuggestion: () => void;
}

export function AuthorFileEditorSuggestionNavigator({
    suggestionsLeft,
    goToThePreviousSuggestion,
    goToTheNextSuggestion,
}: AuthorFileEditorSuggestionNavigatorProps) {
    if (suggestionsLeft === 0) {
        return null;
    }
    return (
        <ReactBootstrap.InputGroup size="sm" className="w-auto">
            <ReactBootstrap.Button
                variant="outline-warning"
                title="Bring the previous suggestion into view"
                aria-label="Previous suggestion"
                onClick={goToThePreviousSuggestion}
            >
                <i className="codicon codicon-arrow-up" />
            </ReactBootstrap.Button>
            <ReactBootstrap.InputGroup.Text>
                {suggestionsLeft === 1
                    ? "1 suggestion"
                    : `${suggestionsLeft} suggestions`}
            </ReactBootstrap.InputGroup.Text>
            <ReactBootstrap.Button
                variant="outline-warning"
                title="Bring the next suggestion into view"
                aria-label="Next suggestion"
                onClick={goToTheNextSuggestion}
            >
                <i className="codicon codicon-arrow-down" />
            </ReactBootstrap.Button>
        </ReactBootstrap.InputGroup>
    );
}
