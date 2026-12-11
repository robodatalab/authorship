import * as Vitest from "vitest";

import * as AuthorFileSession from "../../../extension/vscode_runtime/author_file_session";
import * as Vscode from "../vscode";

Vitest.describe("registering a manager", () => {
    Vitest.it("gives back the manager registered with it", () => {
        class TestedManager {}
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
        const testedManager = new TestedManager();
        session.registerManager(testedManager);

        const foundManager = session.getManager(TestedManager);

        Vitest.expect(foundManager).toBe(testedManager);
    });

    Vitest.it("gives nothing once the manager is unregistered", () => {
        class TestedManager {}
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
        const testedManager = new TestedManager();
        const managerRegistration = session.registerManager(testedManager);
        managerRegistration.dispose();

        const foundManager = session.getManager(TestedManager);

        Vitest.expect(foundManager).toBeNull();
    });

    Vitest.it("gives nothing for a kind of manager it does not have", () => {
        class TestedManager {}
        class OtherManager {}
        const session = AuthorFileSession.AuthorFileSession.fromText(
            Vscode.Uri.file("/stories/the_door.author") as never,
            `<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );
        session.registerManager(new TestedManager());

        const foundManager = session.getManager(OtherManager);

        Vitest.expect(foundManager).toBeNull();
    });
});
