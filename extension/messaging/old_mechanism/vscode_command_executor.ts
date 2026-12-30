import * as vscode from "vscode";

import * as CommandSerialization from "./old_mechanism/command_serialization";

class WaitingCommand<Target> {
    constructor(
        readonly command: RuntimeCommand<Target>,
        readonly onProcessed: () => void,
        readonly onFailed: (failure: unknown) => void,
    ) {}
}

export interface RuntimeCommand<Target> {
    invoke(target: Target): void | Promise<void>;
}

export class VsCodeCommandExecutor<Target> {
    private readonly commandsWaiting: WaitingCommand<Target>[] = [];
    private isNextCommandScheduled = false;

    constructor(
        private readonly target: Target,
        private readonly log: vscode.LogOutputChannel,
    ) {}

    deserializeAndExecuteMessage(text: string): void {
        const command =
            CommandSerialization.deserializeCommand<RuntimeCommand<Target>>(
                text,
            );
        void this.send(command);
    }

    send(command: RuntimeCommand<Target>): Promise<void> {
        const commandProcessed = new Promise<void>((resolve, reject) => {
            const waitingCommand = new WaitingCommand(command, resolve, reject);
            this.commandsWaiting.push(waitingCommand);
        });
        this.log.debug(
            `${command.constructor.name} joins the queue, ${this.commandsWaiting.length} waiting`,
        );
        this.scheduleNextCommand();
        return commandProcessed;
    }

    private scheduleNextCommand(): void {
        if (this.isNextCommandScheduled || this.commandsWaiting.length === 0) {
            return;
        }
        this.isNextCommandScheduled = true;
        setTimeout(() => {
            void this.processNextCommand();
        }, 0);
    }

    private async processNextCommand(): Promise<void> {
        const waitingCommand = this.commandsWaiting.shift();
        if (waitingCommand !== undefined) {
            try {
                await this.processCommand(waitingCommand.command);
                waitingCommand.onProcessed();
            } catch (failure) {
                waitingCommand.onFailed(failure);
            }
        }
        this.isNextCommandScheduled = false;
        this.scheduleNextCommand();
    }

    private async processCommand(
        command: RuntimeCommand<Target>,
    ): Promise<void> {
        const name = command.constructor.name;
        const began = Date.now();
        this.log.debug(`${name} begins`);
        try {
            await command.invoke(this.target);
            this.log.debug(`${name} ends after ${Date.now() - began}ms`);
        } catch (failure) {
            this.log.error(
                `${name} failed after ${Date.now() - began}ms, and the queue carries on`,
                failure,
            );
            throw failure;
        }
    }
}
