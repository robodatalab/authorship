import * as vscode from "vscode";

import * as Health from "../server/health";
import * as State from "./state";

const MILLISECONDS_BETWEEN_SERVER_PHASE_READINGS = 2_000;

export class ServerStatusBarItem implements vscode.Disposable {
    private readonly statusBarItem: vscode.StatusBarItem;
    private readonly phaseReadingTimer: NodeJS.Timeout;
    private serverPhase: State.ServerPhase = "offline";

    constructor() {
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
            await Health.serverHealth();
            this.serverPhase = "ready";
        } catch (unanswered) {
            if (!Health.theServerTookTooLongToAnswer(unanswered)) {
                this.serverPhase = "offline";
            }
        }
        this.showInTheStatusBar();
    }

    private showInTheStatusBar(): void {
        const reading = State.renderStatus(this.serverPhase);
        this.statusBarItem.text = reading.text;
        this.statusBarItem.tooltip = reading.tooltip;
    }

    dispose(): void {
        clearInterval(this.phaseReadingTimer);
        this.statusBarItem.dispose();
    }
}
