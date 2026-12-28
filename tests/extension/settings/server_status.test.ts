import * as Vitest from "vitest";

import * as State from "../../../extension/vscode_runtime/settings/server_status";

Vitest.describe("renderStatus", () => {
    Vitest.it("names the extension, not the model, when offline", () => {
        Vitest.expect(State.renderStatus("offline").text).toMatch(
            /^\$\(book\) Authorship: /,
        );
    });

    Vitest.it("names the extension, not the model, when ready", () => {
        Vitest.expect(State.renderStatus("ready").text).toMatch(
            /^\$\(book\) Authorship: /,
        );
    });

    Vitest.it(
        "reads as ok when working, rather than talking about the model",
        () => {
            Vitest.expect(State.renderStatus("ready").text).toBe(
                "$(book) Authorship: ok",
            );
        },
    );

    Vitest.it(
        "never offers to start a server the extension does not start, when offline",
        () => {
            Vitest.expect(State.renderStatus("offline").tooltip).not.toMatch(
                /click/i,
            );
        },
    );

    Vitest.it(
        "never offers to start a server the extension does not start, when ready",
        () => {
            Vitest.expect(State.renderStatus("ready").tooltip).not.toMatch(
                /click/i,
            );
        },
    );
});
