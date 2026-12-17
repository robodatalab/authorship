import * as vscode from "vscode";

import type * as AuthorFileSession from "./author_file_session";
import * as CommandSerialization from "./command_serialization";

class WaitingCommand {
    constructor(
        readonly command: RuntimeCommand,
        readonly onProcessed: () => void,
        readonly onFailed: (failure: unknown) => void,
    ) {}
}

export interface RuntimeCommand {
    invoke(session: AuthorFileSession.AuthorFileSession): void | Promise<void>;
}

export class VsCodeCommandExecutor {
    private readonly commandsWaiting: WaitingCommand[] = [];
    private isNextCommandScheduled = false;

    constructor(
        private readonly session: AuthorFileSession.AuthorFileSession,
        private readonly log: vscode.LogOutputChannel,
    ) {}

    deserializeAndExecuteMessage(text: string): void {
        const command =
            CommandSerialization.deserializeCommand<RuntimeCommand>(text);
        void this.send(command);
    }

    send(command: RuntimeCommand): Promise<void> {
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

    private async processCommand(command: RuntimeCommand): Promise<void> {
        const name = command.constructor.name;
        const began = Date.now();
        this.log.debug(`${name} begins`);
        try {
            await command.invoke(this.session);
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
