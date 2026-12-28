import * as vscode from "vscode";

export function authorshipPanelPage(
    webview: vscode.Webview,
    extension: vscode.Uri,
): string {
    const distFolder = vscode.Uri.joinPath(extension, "dist");
    const script = webview.asWebviewUri(
        vscode.Uri.joinPath(distFolder, "authorship_panel.js"),
    );
    const style = webview.asWebviewUri(
        vscode.Uri.joinPath(distFolder, "authorship_panel.css"),
    );
    const nonce = scriptNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<meta http-equiv="Content-Security-Policy"
		content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; font-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<link href="${style}" rel="stylesheet">
	<title>Authorship</title>
</head>
<body>
	<div id="authorship-panel-root"></div>
	<script nonce="${nonce}" src="${script}"></script>
</body>
</html>`;
}

function scriptNonce(): string {
    const characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let nonce = "";
    for (let character = 0; character < 32; character++) {
        nonce += characters.charAt(
            Math.floor(Math.random() * characters.length),
        );
    }
    return nonce;
}
