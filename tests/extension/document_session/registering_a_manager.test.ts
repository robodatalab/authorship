import * as Vitest from "vitest";

import type * as DocumentSession from "../../../extension/document_session/document_session";
import * as Vscode from "../vscode";
import * as TextDocumentSession from "./text_document_session";

Vitest.describe("registering a manager", () => {
    Vitest.it("gives back the manager registered with it", () => {
        class TestedManager implements DocumentSession.ContentManager<
            TextDocumentSession.TextDocument,
            TextDocumentSession.TextDiff
        > {
            onAttached(): void {}
            onDetached(): void {}
        }
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
        );
        const testedManager = new TestedManager();
        session.registerManager(testedManager);

        const foundManager = session.getManager(TestedManager);

        Vitest.expect(foundManager).toBe(testedManager);
    });

    Vitest.it("gives nothing once the manager is unregistered", () => {
        class TestedManager implements DocumentSession.ContentManager<
            TextDocumentSession.TextDocument,
            TextDocumentSession.TextDiff
        > {
            onAttached(): void {}
            onDetached(): void {}
        }
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
        );
        const testedManager = new TestedManager();
        const managerRegistration = session.registerManager(testedManager);
        managerRegistration.dispose();

        const foundManager = session.getManager(TestedManager);

        Vitest.expect(foundManager).toBeNull();
    });

    Vitest.it("gives nothing for a kind of manager it does not have", () => {
        class TestedManager implements DocumentSession.ContentManager<
            TextDocumentSession.TextDocument,
            TextDocumentSession.TextDiff
        > {
            onAttached(): void {}
            onDetached(): void {}
        }
        class OtherManager implements DocumentSession.ContentManager<
            TextDocumentSession.TextDocument,
            TextDocumentSession.TextDiff
        > {
            onAttached(): void {}
            onDetached(): void {}
        }
        const session = new TextDocumentSession.TextDocumentSession(
            Vscode.Uri.file("/notes/list.txt") as never,
            new TextDocumentSession.TextDocument("milk"),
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
                session: TextDocumentSession.TextDocumentSession;
            }[] = [];
            class TestedManager implements DocumentSession.ContentManager<
                TextDocumentSession.TextDocument,
                TextDocumentSession.TextDiff
            > {
                onAttached(
                    attachedSession: TextDocumentSession.TextDocumentSession,
                ): void {
                    notifications.push({
                        notification: "attached",
                        session: attachedSession,
                    });
                }
                onDetached(
                    detachedSession: TextDocumentSession.TextDocumentSession,
                ): void {
                    notifications.push({
                        notification: "detached",
                        session: detachedSession,
                    });
                }
            }
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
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
                session: TextDocumentSession.TextDocumentSession;
            }[] = [];
            class TestedManager implements DocumentSession.ContentManager<
                TextDocumentSession.TextDocument,
                TextDocumentSession.TextDiff
            > {
                onAttached(
                    attachedSession: TextDocumentSession.TextDocumentSession,
                ): void {
                    notifications.push({
                        notification: "attached",
                        session: attachedSession,
                    });
                }
                onDetached(
                    detachedSession: TextDocumentSession.TextDocumentSession,
                ): void {
                    notifications.push({
                        notification: "detached",
                        session: detachedSession,
                    });
                }
            }
            const session = new TextDocumentSession.TextDocumentSession(
                Vscode.Uri.file("/notes/list.txt") as never,
                new TextDocumentSession.TextDocument("milk"),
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
