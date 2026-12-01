import * as vscode from "vscode";

import * as Model from "./model";

export function settingsUri(document: vscode.Uri): vscode.Uri | undefined {
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document);
    return workspaceFolder
        ? vscode.Uri.joinPath(
              workspaceFolder.uri,
              Model.SETTINGS_FOLDER,
              Model.SETTINGS_FILE,
          )
        : undefined;
}

export async function loadTemplates(
    document: vscode.Uri,
): Promise<Model.Templates> {
    const settingsFile = settingsUri(document);
    if (!settingsFile) {
        return Model.EMPTY_TEMPLATES;
    }
    if (!(await fileExists(settingsFile))) {
        await writeEmptySettings(settingsFile);
        return Model.EMPTY_TEMPLATES;
    }
    let settingsJson: string;
    try {
        settingsJson = new TextDecoder().decode(
            await vscode.workspace.fs.readFile(settingsFile),
        );
    } catch {
        return Model.EMPTY_TEMPLATES;
    }
    try {
        return await Model.readSettings(settingsJson, (fileName) =>
            proseInFile(vscode.Uri.joinPath(settingsFile, "..", fileName)),
        );
    } catch (unreadable) {
        void vscode.window.showWarningMessage(
            `${Model.SETTINGS_FOLDER}/${Model.SETTINGS_FILE} could not be read (${whatWentWrong(unreadable)}). ` +
                "Authorship is starting these pages empty until it is fixed.",
        );
        return Model.EMPTY_TEMPLATES;
    }
}

export function watchSettings(
    document: vscode.Uri,
    settingsChanged: () => void,
): vscode.Disposable {
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document);
    if (!workspaceFolder) {
        return new vscode.Disposable(() => undefined);
    }
    const settingsWatcher = vscode.workspace.createFileSystemWatcher(
        new vscode.RelativePattern(
            workspaceFolder,
            `${Model.SETTINGS_FOLDER}/*`,
        ),
    );
    return vscode.Disposable.from(
        settingsWatcher.onDidCreate(settingsChanged),
        settingsWatcher.onDidChange(settingsChanged),
        settingsWatcher.onDidDelete(settingsChanged),
        settingsWatcher,
    );
}

async function writeEmptySettings(settingsFile: vscode.Uri): Promise<void> {
    try {
        await vscode.workspace.fs.createDirectory(
            vscode.Uri.joinPath(settingsFile, ".."),
        );
        await vscode.workspace.fs.writeFile(
            settingsFile,
            new TextEncoder().encode(Model.BLANK_SETTINGS),
        );
    } catch {}
}

async function proseInFile(file: vscode.Uri): Promise<string> {
    try {
        return new TextDecoder().decode(
            await vscode.workspace.fs.readFile(file),
        );
    } catch {
        return "";
    }
}

async function fileExists(file: vscode.Uri): Promise<boolean> {
    try {
        await vscode.workspace.fs.stat(file);
        return true;
    } catch {
        return false;
    }
}

function whatWentWrong(failure: unknown): string {
    const message = (failure as { message?: unknown } | null)?.message;
    return typeof message === "string" ? message : String(failure);
}
