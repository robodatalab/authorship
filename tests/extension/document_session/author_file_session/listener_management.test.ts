import * as Vitest from "vitest";

import * as AuthorFileSession from "../../../../extension/document_session/author_file_session";
import * as Vscode from "../../vscode";

Vitest.describe("attaching and detaching a listener", () => {
    Vitest.it(
        "tells a document listener, with its session, when it is attached and when it is detached",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
            );
            const notifications: {
                notification: string;
                session: AuthorFileSession.AuthorFileSession;
            }[] = [];
            const subscription = session.subscribeToDocument({
                onAttached: (
                    attachedSession: AuthorFileSession.AuthorFileSession,
                ) => {
                    notifications.push({
                        notification: "attached",
                        session: attachedSession,
                    });
                },
                onDocument: (
                    changedSession: AuthorFileSession.AuthorFileSession,
                ) => {
                    notifications.push({
                        notification: "document",
                        session: changedSession,
                    });
                },
                onDetached: (
                    detachedSession: AuthorFileSession.AuthorFileSession,
                ) => {
                    notifications.push({
                        notification: "detached",
                        session: detachedSession,
                    });
                },
            });

            subscription.dispose();

            Vitest.expect(notifications).toEqual([
                { notification: "attached", session },
                { notification: "document", session },
                { notification: "detached", session },
            ]);
        },
    );

    Vitest.it(
        "tells a diff listener, with its session, when it is attached and when it is detached",
        () => {
            const storyFile = Vscode.Uri.file("/stories/the_door.author");
            const session = AuthorFileSession.AuthorFileSession.fromText(
                storyFile as never,
                `<!-- cell: markdown id="c1" -->

1 2 3 4 5
`,
            );
            const notifications: {
                notification: string;
                session: AuthorFileSession.AuthorFileSession;
            }[] = [];
            const subscription = session.subscribeToDiffs({
                onAttached: (
                    attachedSession: AuthorFileSession.AuthorFileSession,
                ) => {
                    notifications.push({
                        notification: "attached",
                        session: attachedSession,
                    });
                },
                onDiff: (
                    changedSession: AuthorFileSession.AuthorFileSession,
                ) => {
                    notifications.push({
                        notification: "diff",
                        session: changedSession,
                    });
                },
                onDetached: (
                    detachedSession: AuthorFileSession.AuthorFileSession,
                ) => {
                    notifications.push({
                        notification: "detached",
                        session: detachedSession,
                    });
                },
            });

            subscription.dispose();

            Vitest.expect(notifications).toEqual([
                { notification: "attached", session },
                { notification: "detached", session },
            ]);
        },
    );
});
