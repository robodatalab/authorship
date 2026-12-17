import type * as AuthorFileSession from "../author_file_session";
import * as vscode from "vscode";

import * as CommandSerialization from "../command_serialization";
import type * as VscodeCommandExecutor from "../vscode_command_executor";
import * as DivideManuscript from "../parts/divide_manuscript";

@CommandSerialization.registerCommand
export class DivideIntoPartsCommand
    implements VscodeCommandExecutor.RuntimeCommand
{
    async invoke(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const dividedManuscript = await DivideManuscript.divideManuscript(
            session.uri,
            session.document.cells,
        );
        void vscode.window.showInformationMessage(
            dividedManuscript.partFilesWritten === 0
                ? `Nothing to divide — add a Divider where ${vscode.workspace.asRelativePath(session.uri)} should break.`
                : `Wrote ${dividedManuscript.partFilesWritten} ${dividedManuscript.partFilesWritten === 1 ? "part" : "parts"} to ${vscode.workspace.asRelativePath(dividedManuscript.partsFolder)}`,
        );
    }
}
