import * as ReactBootstrap from "react-bootstrap";

export interface ModelServingStatus {
    model: string;
    status: string;
}

function badgeOfTheStatus(status: string): string {
    if (status === "running") {
        return "success";
    }
    if (status === "not_started" || status === "deploying") {
        return "warning";
    }
    return "secondary";
}

/** null means the server did not answer; a list is its models. */
export function AuthorshipPanelServingStatus({
    models,
}: {
    models: ModelServingStatus[] | null;
}) {
    if (models === null) {
        return (
            <ReactBootstrap.Alert variant="danger" className="m-2">
                Model server offline
            </ReactBootstrap.Alert>
        );
    }

    return (
        <ReactBootstrap.ListGroup variant="flush">
            {models.map((model) => (
                <ReactBootstrap.ListGroup.Item
                    key={model.model}
                    className="d-flex align-items-center gap-2"
                >
                    <span
                        className="text-truncate text-secondary me-auto"
                        title={model.model}
                    >
                        {model.model}
                    </span>
                    <ReactBootstrap.Badge bg={badgeOfTheStatus(model.status)}>
                        {model.status}
                    </ReactBootstrap.Badge>
                </ReactBootstrap.ListGroup.Item>
            ))}
        </ReactBootstrap.ListGroup>
    );
}
