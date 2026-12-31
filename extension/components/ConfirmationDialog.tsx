import * as React from "react";
import * as ui from "react-bootstrap";
import * as ConfirmationController from "./confirmation_controller";

interface ConfirmationDialogState {
    confirmation: ConfirmationController.Confirmation | null;
}

export class ConfirmationDialog
    extends React.Component<object, ConfirmationDialogState>
    implements ConfirmationController.ConfirmationListener
{
    state: ConfirmationDialogState = { confirmation: null };
    private readonly controller =
        ConfirmationController.ConfirmationController.getInstance();

    componentDidMount(): void {
        this.controller.addListener(this);
    }

    componentWillUnmount(): void {
        this.controller.removeListener(this);
    }

    showConfirmation(
        confirmation: ConfirmationController.Confirmation | null,
    ): void {
        this.setState({ confirmation });
    }

    render() {
        const { confirmation } = this.state;
        return (
            <ui.Modal
                show={confirmation !== null}
                onHide={this.controller.decline}
                animation={false}
            >
                <ui.Modal.Body>{confirmation?.question}</ui.Modal.Body>
                <ui.Modal.Footer>
                    <ui.Button onClick={this.controller.confirm}>
                        {confirmation?.confirmLabel}
                    </ui.Button>
                    <ui.Button
                        variant="secondary"
                        onClick={this.controller.decline}
                    >
                        Cancel
                    </ui.Button>
                </ui.Modal.Footer>
            </ui.Modal>
        );
    }
}
