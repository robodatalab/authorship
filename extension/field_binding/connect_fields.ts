import * as path from "node:path";
import * as TypeScript from "typescript";

const CALLBACK_NAMES = new Map([
    ["value", "onChange"],
    ["checked", "onChange"],
    ["markdown", "onChanged"],
]);
const EVENT_PROP = /^on[A-Z]/;
const FIELD_EDITS_MODULE = path.join(import.meta.dirname, "field_edits");

class Insertion {
    readonly position: number;
    readonly text: string;

    constructor(position: number, text: string) {
        this.position = position;
        this.text = text;
    }
}

/**
 * Lets a renderer give a component a field of an object, as in
 * `<MarkdownEditor markdown={cell.markdown} />`: what the user changes in the
 * component runs the setter of that field. A field without a setter is
 * read-only. Runs on the source of a renderer, as a webpack loader or a Vite
 * transform.
 */
export function connectFields(source: string): string {
    const file = TypeScript.createSourceFile(
        "renderers.tsx",
        source,
        TypeScript.ScriptTarget.Latest,
        true,
        TypeScript.ScriptKind.TSX,
    );
    const insertions: Insertion[] = [];
    findInsertions(file, insertions);
    if (insertions.length === 0) {
        return source;
    }
    const connectedSource = insert(source, insertions);
    const fieldEditsModule = JSON.stringify(FIELD_EDITS_MODULE);
    return `import * as FieldEdits from ${fieldEditsModule}; ${connectedSource}`;
}

export default connectFields;

function findInsertions(node: TypeScript.Node, insertions: Insertion[]): void {
    if (TypeScript.isJsxAttributes(node)) {
        connectProps(node, insertions);
    }
    for (const child of node.getChildren()) {
        findInsertions(child, insertions);
    }
}

function connectProps(
    props: TypeScript.JsxAttributes,
    insertions: Insertion[],
): void {
    const givenNames = namesOf(props);
    for (const prop of props.properties) {
        const field = fieldGivenTo(prop);
        if (field === null) {
            continue;
        }
        const name = prop.name!.getText();
        const owner = field.expression.getText();
        if (EVENT_PROP.test(name)) {
            const methodEnd = field.getEnd();
            const binding = new Insertion(methodEnd, `?.bind(${owner})`);
            insertions.push(binding);
            continue;
        }
        const callbackName = CALLBACK_NAMES.get(name);
        if (callbackName === undefined || givenNames.has(callbackName)) {
            continue;
        }
        const fieldName = field.name.getText();
        const propEnd = prop.getEnd();
        const callback = new Insertion(
            propEnd,
            ` ${callbackName}={FieldEdits.editOf(${owner}, "${fieldName}")}`,
        );
        insertions.push(callback);
    }
}

function namesOf(props: TypeScript.JsxAttributes): Set<string> {
    const names = new Set<string>();
    for (const prop of props.properties) {
        if (TypeScript.isJsxAttribute(prop)) {
            const name = prop.name.getText();
            names.add(name);
        }
    }
    return names;
}

function fieldGivenTo(
    prop: TypeScript.JsxAttributeLike,
): TypeScript.PropertyAccessExpression | null {
    if (
        !TypeScript.isJsxAttribute(prop) ||
        prop.initializer === undefined ||
        !TypeScript.isJsxExpression(prop.initializer)
    ) {
        return null;
    }
    const given = prop.initializer.expression;
    if (
        given === undefined ||
        !TypeScript.isPropertyAccessExpression(given) ||
        given.questionDotToken !== undefined
    ) {
        return null;
    }
    return given;
}

function insert(source: string, insertions: Insertion[]): string {
    let connectedSource = "";
    let copiedUntil = 0;
    for (const insertion of insertions) {
        const copied = source.slice(copiedUntil, insertion.position);
        connectedSource += copied + insertion.text;
        copiedUntil = insertion.position;
    }
    const rest = source.slice(copiedUntil);
    return connectedSource + rest;
}
