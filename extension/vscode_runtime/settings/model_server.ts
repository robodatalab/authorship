import * as vscode from "vscode";

import * as AsyncJobs from "../../async_jobs/async_jobs";
import * as ServerConnection from "../../async_jobs/server_connection";
import type * as ServerProcess from "../../async_jobs/server_process";
import * as AsyncJobProgressTracker from "../webview_commands/async_job_progress_tracker";

const SERVER_PORT_THE_EXTENSION_SHIPS_WITH = 8765;

const SERVER_PORT_FROM_THE_LAUNCH_CONFIGURATION =
    "AUTHORSHIP_MODEL_SERVER_PORT";

export function serverPort(): number {
    const portForThisWindow =
        process.env[SERVER_PORT_FROM_THE_LAUNCH_CONFIGURATION] ??
        vscode.workspace
            .getConfiguration("authorship")
            .get<number>("modelServerPort");
    return Number(portForThisWindow) || SERVER_PORT_THE_EXTENSION_SHIPS_WITH;
}

export function theLaunchConfigurationOwnsTheServer(): boolean {
    return process.env[SERVER_PORT_FROM_THE_LAUNCH_CONFIGURATION] !== undefined;
}

export const MODEL_SERVER: ServerProcess.PythonServer = {
    pythonModule: "server",
    installationTitle: "Authorship: installing the writing model",
    installationFailure: "Authorship could not install the writing model",
};

export const CONNECTION = new ServerConnection.ServerConnection(serverPort);

const PROGRESS_TRACKER =
    AsyncJobProgressTracker.AsyncJobProgressTracker.getInstance();

export const JOBS = new AsyncJobs.AsyncJobs(CONNECTION, PROGRESS_TRACKER);
