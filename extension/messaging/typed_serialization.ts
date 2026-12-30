interface Serializable {
    serialize(): string;
}

interface SerializableType {
    deserialize(text: string): Serializable;
}

interface SerializedInstance {
    $type: [string, string];
    $text: string;
}

const MODULES_WITH_TYPES = new Map<string, object>();

export function registerTypes(moduleId: string, module: object): void {
    MODULES_WITH_TYPES.set(moduleId, module);
}

export function serializeValue(value: unknown): unknown {
    if (typeof value !== "object" || value === null) {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map(serializeValue);
    }
    if (isPlainObject(value)) {
        const fields = Object.entries(value);
        const serializedFields = fields.map(serializeField);
        return Object.fromEntries(serializedFields);
    }
    return serializeInstance(value as Serializable);
}

export function deserializeValue(value: unknown): unknown {
    if (typeof value !== "object" || value === null) {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map(deserializeValue);
    }
    if ("$type" in value) {
        return deserializeInstance(value as SerializedInstance);
    }
    const serializedFields = Object.entries(value);
    const fields = serializedFields.map(deserializeField);
    return Object.fromEntries(fields);
}

function isPlainObject(value: object): boolean {
    const prototype = Object.getPrototypeOf(value);
    return prototype === null || Object.getPrototypeOf(prototype) === null;
}

function serializeField([name, value]: [string, unknown]): [string, unknown] {
    const serializedValue = serializeValue(value);
    return [name, serializedValue];
}

function deserializeField([name, value]: [string, unknown]): [string, unknown] {
    const deserializedValue = deserializeValue(value);
    return [name, deserializedValue];
}

function serializeInstance(instance: Serializable): SerializedInstance {
    for (const [moduleId, module] of MODULES_WITH_TYPES) {
        for (const [typeName, type] of Object.entries(module)) {
            if (type === instance.constructor) {
                const text = instance.serialize();
                return { $type: [moduleId, typeName], $text: text };
            }
        }
    }
    throw new Error(
        `${instance.constructor.name} cannot be sent: it needs serialize() and static deserialize()`,
    );
}

function deserializeInstance({
    $type: [moduleId, typeName],
    $text,
}: SerializedInstance): Serializable {
    const module = MODULES_WITH_TYPES.get(moduleId) as Record<
        string,
        SerializableType
    >;
    const type = module[typeName];
    return type.deserialize($text);
}
