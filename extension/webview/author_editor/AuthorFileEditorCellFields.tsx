import * as React from "react";
import * as ReactBootstrap from "react-bootstrap";

export interface AuthorFileEditorCellField {
    label: string;
    said: string;
    placeholder?: string;
    multiline?: boolean;
    onSaid: (said: string) => void;
}

export interface AuthorFileEditorCellCheckbox {
    label: string;
    isChecked: boolean;
    onChecked: (isChecked: boolean) => void;
}

interface AuthorFileEditorCellFieldsProps {
    fields: AuthorFileEditorCellField[];
    checkboxes?: AuthorFileEditorCellCheckbox[];
}

export function AuthorFileEditorCellFields({
    fields,
    checkboxes = [],
}: AuthorFileEditorCellFieldsProps) {
    const fieldsId = React.useId();

    return (
        <ReactBootstrap.Stack gap={1}>
            {fields.map((field) => (
                <ReactBootstrap.Form.Group
                    key={field.label}
                    as={ReactBootstrap.Row}
                    className="gx-2 align-items-center"
                    controlId={`${fieldsId}-${field.label}`}
                >
                    <ReactBootstrap.Form.Label
                        column="sm"
                        xs={3}
                        className="text-secondary"
                    >
                        {field.label}
                    </ReactBootstrap.Form.Label>
                    <ReactBootstrap.Col xs={9}>
                        <AuthorFileEditorCellFieldBox
                            said={field.said}
                            placeholder={field.placeholder ?? ""}
                            multiline={field.multiline ?? false}
                            onSaid={field.onSaid}
                        />
                    </ReactBootstrap.Col>
                </ReactBootstrap.Form.Group>
            ))}
            {checkboxes.map((checkbox) => (
                <ReactBootstrap.Form.Check
                    key={checkbox.label}
                    type="checkbox"
                    id={`${fieldsId}-${checkbox.label}`}
                    label={checkbox.label}
                    checked={checkbox.isChecked}
                    onChange={(event) =>
                        checkbox.onChecked(event.currentTarget.checked)
                    }
                />
            ))}
        </ReactBootstrap.Stack>
    );
}

interface AuthorFileEditorCellFieldBoxProps {
    said: string;
    placeholder: string;
    multiline: boolean;
    onSaid: (said: string) => void;
}

function AuthorFileEditorCellFieldBox({
    said,
    placeholder,
    multiline,
    onSaid,
}: AuthorFileEditorCellFieldBoxProps) {
    const [beingTyped, setBeingTyped] = React.useState<string | null>(null);

    return (
        <ReactBootstrap.Form.Control
            as={multiline ? "textarea" : "input"}
            size="sm"
            value={beingTyped ?? said}
            placeholder={placeholder}
            onFocus={() => setBeingTyped(said)}
            onBlur={() => setBeingTyped(null)}
            onChange={(event) => {
                setBeingTyped(event.currentTarget.value);
                onSaid(event.currentTarget.value);
            }}
        />
    );
}
