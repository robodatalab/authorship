import * as vscode from "vscode";
import * as ChildProcess from "node:child_process";

import type * as ServerConnection from "./server_connection";
import * as ServerEnvironment from "./server_environment";

export interface PythonServer {
    readonly pythonModule: string;
    readonly installationTitle: string;
    readonly installationFailure: string;
}

export class ServerProcess implements vscode.Disposable {
    private readonly port: number;
    private serverProcess: ChildProcess.ChildProcess | undefined;
    private disposed = false;

    constructor(
        private readonly context: vscode.ExtensionContext,
        private readonly connection: ServerConnection.ServerConnection,
        private readonly server: PythonServer,
        private readonly log: vscode.OutputChannel,
    ) {
        this.port = connection.port;
        void this.startTheServer();
    }

    private async startTheServer(): Promise<void> {
        const isServerAnswering = await this.connection.isAnswering();
        if (isServerAnswering) {
            this.log.appendLine(
                `a server is already listening on ${this.port}, so this window will use that one`,
            );
            return;
        }

        try {
            const environment = await ServerEnvironment.provision(
                this.context,
                this.server.installationTitle,
                this.log,
            );
            if (this.disposed) {
                return;
            }
            this.spawnTheServer(environment.python.fsPath);
        } catch (failure) {
            const message =
                failure instanceof Error ? failure.message : String(failure);
            this.log.appendLine(`the server could not be started: ${message}`);
            const answer = await vscode.window.showErrorMessage(
                `${this.server.installationFailure}: ${message}`,
                "Show Log",
            );
            if (answer === "Show Log") {
                this.log.show();
            }
        }
    }

    private spawnTheServer(pythonPath: string): void {
        this.log.appendLine(`starting the server on ${this.port}`);
        const serverProcess = ChildProcess.spawn(
            pythonPath,
            ["-m", this.server.pythonModule, "--port", String(this.port)],
            {
                cwd: this.context.extensionUri.fsPath,
            },
        );

        const writeToTheLog = (output: Buffer): void =>
            this.log.append(output.toString());
        serverProcess.stdout.on("data", writeToTheLog);
        serverProcess.stderr.on("data", writeToTheLog);

        serverProcess.on("exit", (exitCode) => {
            if (!this.disposed) {
                this.log.appendLine(`the server exited with ${exitCode}`);
            }
        });

        this.serverProcess = serverProcess;
    }

    dispose(): void {
        this.disposed = true;
        this.serverProcess?.kill();
    }
}
