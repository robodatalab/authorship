import * as vscode from "vscode";

import * as ServerConnection from "./server_connection";

const MILLISECONDS_BETWEEN_SERVER_PHASE_READINGS = 2_000;

export type ServerPhase = "offline" | "ready";

export interface StatusBarReading {
    text: string;
    tooltip: string;
}

export type RenderStatus = (phase: ServerPhase) => StatusBarReading;

export class ServerStatusBarItem implements vscode.Disposable {
    private readonly statusBarItem: vscode.StatusBarItem;
    private readonly phaseReadingTimer: NodeJS.Timeout;
    private serverPhase: ServerPhase = "offline";

    constructor(
        private readonly server: ServerConnection.ServerConnection,
        private readonly renderStatus: RenderStatus,
    ) {
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right,
            100,
        );
        this.showInTheStatusBar();
        this.statusBarItem.show();

        void this.readTheServerPhase();
        this.phaseReadingTimer = setInterval(
            () => void this.readTheServerPhase(),
            MILLISECONDS_BETWEEN_SERVER_PHASE_READINGS,
        );
    }

    private async readTheServerPhase(): Promise<void> {
        try {
            await this.server.getHealth();
            this.serverPhase = "ready";
        } catch (unanswered) {
            if (!ServerConnection.theServerTookTooLongToAnswer(unanswered)) {
                this.serverPhase = "offline";
            }
        }
        this.showInTheStatusBar();
    }

    private showInTheStatusBar(): void {
        const reading = this.renderStatus(this.serverPhase);
        this.statusBarItem.text = reading.text;
        this.statusBarItem.tooltip = reading.tooltip;
    }

    dispose(): void {
        clearInterval(this.phaseReadingTimer);
        this.statusBarItem.dispose();
    }
}
