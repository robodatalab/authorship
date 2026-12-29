class FieldEdit {
    readonly #owner: object;
    readonly #field: string;

    constructor(owner: object, field: string) {
        this.#owner = owner;
        this.#field = field;
        this.apply = this.apply.bind(this);
    }

    apply(change: unknown): void {
        const value = valueReportedBy(change);
        Reflect.set(this.#owner, this.#field, value);
    }
}

function valueReportedBy(change: unknown): unknown {
    if (
        typeof change !== "object" ||
        change === null ||
        !("target" in change)
    ) {
        return change;
    }
    const input = change.target as HTMLInputElement;
    return input.type === "checkbox" ? input.checked : input.value;
}

function hasSetter(owner: object, field: string): boolean {
    let declaring: object | null = owner;
    while (declaring !== null) {
        const property = Object.getOwnPropertyDescriptor(declaring, field);
        if (property !== undefined) {
            return property.set !== undefined;
        }
        declaring = Object.getPrototypeOf(declaring);
    }
    return false;
}

/** The function that runs the setter of a field, or undefined when the field has none. */
export function editOf(
    owner: object,
    field: string,
): ((change: unknown) => void) | undefined {
    const isEditable = hasSetter(owner, field);
    if (!isEditable) {
        return undefined;
    }
    const edit = new FieldEdit(owner, field);
    return edit.apply;
}
