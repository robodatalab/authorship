import * as ReactBootstrap from "react-bootstrap";
import type * as CheckProse from "../../vscode_runtime/runtime_commands/check_prose";

const BADGE_OF_EACH_KIND_OF_ERROR = { style: "info", grammar: "danger" };

interface LinterTooltipProps {
    id?: string;
    errors: CheckProse.ProseCheckError[];
    onFixAsked?: (error: CheckProse.ProseCheckError) => void;
}

export function LinterTooltip({ id, errors, onFixAsked }: LinterTooltipProps) {
    return (
        <ReactBootstrap.ListGroup
            id={id}
            role="tooltip"
            className="shadow-sm"
            style={{ maxWidth: 320 }}
        >
            {errors.map((error) => (
                <ReactBootstrap.ListGroup.Item
                    key={`${error.cellId}:${error.startCharacterOffsetInCell}`}
                >
                    <ReactBootstrap.Badge
                        bg={BADGE_OF_EACH_KIND_OF_ERROR[error.isAnErrorOf]}
                    >
                        {error.isAnErrorOf}
                    </ReactBootstrap.Badge>
                    <div>{error.reasonForError}</div>
                    {error.correctVersion !== "" && (
                        <ReactBootstrap.Button
                            size="sm"
                            variant="secondary"
                            onClick={() => onFixAsked?.(error)}
                        >
                            Fix It
                        </ReactBootstrap.Button>
                    )}
                </ReactBootstrap.ListGroup.Item>
            ))}
        </ReactBootstrap.ListGroup>
    );
}
