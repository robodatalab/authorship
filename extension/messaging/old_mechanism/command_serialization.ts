type CommandType = abstract new (...args: never[]) => object;

interface SerializedCommand {
    type: string;
    fields: Record<string, unknown>;
}

const REGISTERED_COMMAND_TYPES = new Map<string, CommandType>();

export function registerCommand(
    commandType: CommandType,
    context: ClassDecoratorContext,
): void {
    const commandTypeName = String(context.name);
    REGISTERED_COMMAND_TYPES.set(commandTypeName, commandType);
}

export function serializeCommand(command: object): string {
    const commandTypeName = command.constructor.name;
    const registeredCommandType =
        REGISTERED_COMMAND_TYPES.get(commandTypeName) ?? null;
    if (registeredCommandType !== command.constructor) {
        throw new Error(`No command is registered as "${commandTypeName}"`);
    }
    const fields = { ...command };
    const text = serializeCommandNamed(commandTypeName, fields);
    return text;
}

/** For a command whose class exists only on the side that executes it. */
export function serializeCommandNamed(
    commandTypeName: string,
    fields: Record<string, unknown>,
): string {
    const serializedCommand: SerializedCommand = {
        type: commandTypeName,
        fields,
    };
    const text = JSON.stringify(serializedCommand);
    return text;
}

export function deserializeCommand<Command extends object>(
    text: string,
): Command {
    const serializedCommand = JSON.parse(text) as SerializedCommand;
    const commandType =
        REGISTERED_COMMAND_TYPES.get(serializedCommand.type) ?? null;
    if (commandType === null) {
        throw new Error(
            `No command is registered as "${serializedCommand.type}"`,
        );
    }
    const commandPrototype = commandType.prototype as Command;
    const commandWithoutFields = Object.create(commandPrototype) as Command;
    const command = Object.assign(
        commandWithoutFields,
        serializedCommand.fields,
    );
    return command;
}
