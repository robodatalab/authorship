import * as Vitest from "vitest";

import * as AuthorFileSession from "../../../../extension/document_session/author_file_session";
import * as Vscode from "../../vscode";

Vitest.describe("registering a manager", () => {
    Vitest.it("gives back the manager registered with it", () => {
        class TestedManager implements AuthorFileSession.ContentManager {
            onAttached(): void {}
            onDetached(): void {}
        }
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
        class TestedManager implements AuthorFileSession.ContentManager {
            onAttached(): void {}
            onDetached(): void {}
        }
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
        class TestedManager implements AuthorFileSession.ContentManager {
            onAttached(): void {}
            onDetached(): void {}
        }
        class OtherManager implements AuthorFileSession.ContentManager {
            onAttached(): void {}
            onDetached(): void {}
        }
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

    Vitest.it(
        "tells a manager, with its session, when it is registered and when it is unregistered",
        () => {
            const notifications: {
                notification: string;
                session: AuthorFileSession.AuthorFileSession;
            }[] = [];
            class TestedManager implements AuthorFileSession.ContentManager {
                onAttached(
                    attachedSession: AuthorFileSession.AuthorFileSession,
                ): void {
                    notifications.push({
                        notification: "attached",
                        session: attachedSession,
                    });
                }
                onDetached(
                    detachedSession: AuthorFileSession.AuthorFileSession,
                ): void {
                    notifications.push({
                        notification: "detached",
                        session: detachedSession,
                    });
                }
            }
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );
            const managerRegistration = session.registerManager(
                new TestedManager(),
            );
            managerRegistration.dispose();

            Vitest.expect(notifications).toEqual([
                { notification: "attached", session },
                { notification: "detached", session },
            ]);
        },
    );

    Vitest.it(
        "detaches the managers still registered when the session is disposed",
        () => {
            const notifications: {
                notification: string;
                session: AuthorFileSession.AuthorFileSession;
            }[] = [];
            class TestedManager implements AuthorFileSession.ContentManager {
                onAttached(
                    attachedSession: AuthorFileSession.AuthorFileSession,
                ): void {
                    notifications.push({
                        notification: "attached",
                        session: attachedSession,
                    });
                }
                onDetached(
                    detachedSession: AuthorFileSession.AuthorFileSession,
                ): void {
                    notifications.push({
                        notification: "detached",
                        session: detachedSession,
                    });
                }
            }
            const session = AuthorFileSession.AuthorFileSession.fromText(
                Vscode.Uri.file("/stories/the_door.author") as never,
                `<!-- cell: markdown id="c1" -->

She saw the door.
`,
            );
            session.registerManager(new TestedManager());
            session.dispose();

            Vitest.expect(notifications).toEqual([
                { notification: "attached", session },
                { notification: "detached", session },
            ]);
        },
    );
});
