import type * as AuthorFileSession from "../author_file_session";
import * as VscodeCommandExecutor from "../../messaging/vscode_command_executor";

export type RuntimeCommand =
    VscodeCommandExecutor.RuntimeCommand<AuthorFileSession.AuthorFileSession>;

export const VsCodeCommandExecutor =
    VscodeCommandExecutor.VsCodeCommandExecutor<AuthorFileSession.AuthorFileSession>;

export type VsCodeCommandExecutor =
    VscodeCommandExecutor.VsCodeCommandExecutor<AuthorFileSession.AuthorFileSession>;
