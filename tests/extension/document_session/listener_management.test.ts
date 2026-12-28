import * as Vitest from "vitest";

import * as Vscode from "../vscode";
import * as TextDocumentSession from "./text_document_session";

Vitest.describe("attaching and detaching a listener", () => {
    Vitest.it(
        "tells a document listener, with its session, when it is attached and when it is detached",
        () => {
            const file = Vscode.Uri.file("/notes/list.txt");
            const session = new TextDocumentSession.TextDocumentSession(
                file as never,
                new TextDocumentSession.TextDocument("milk"),
            );
            const notifications: {
                notification: string;
                session: TextDocumentSession.TextDocumentSession;
            }[] = [];
            const subscription = session.subscribeToDocument({
                onAttached: (
                    attachedSession: TextDocumentSession.TextDocumentSession,
                ) => {
                    notifications.push({
                        notification: "attached",
                        session: attachedSession,
                    });
                },
                onDocument: (
                    changedSession: TextDocumentSession.TextDocumentSession,
                ) => {
                    notifications.push({
                        notification: "document",
                        session: changedSession,
                    });
                },
                onDetached: (
                    detachedSession: TextDocumentSession.TextDocumentSession,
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
            const file = Vscode.Uri.file("/notes/list.txt");
            const session = new TextDocumentSession.TextDocumentSession(
                file as never,
                new TextDocumentSession.TextDocument("milk"),
            );
            const notifications: {
                notification: string;
                session: TextDocumentSession.TextDocumentSession;
            }[] = [];
            const subscription = session.subscribeToDiffs({
                onAttached: (
                    attachedSession: TextDocumentSession.TextDocumentSession,
                ) => {
                    notifications.push({
                        notification: "attached",
                        session: attachedSession,
                    });
                },
                onDiff: (
                    changedSession: TextDocumentSession.TextDocumentSession,
                ) => {
                    notifications.push({
                        notification: "diff",
                        session: changedSession,
                    });
                },
                onDetached: (
                    detachedSession: TextDocumentSession.TextDocumentSession,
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
