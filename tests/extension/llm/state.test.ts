import * as Vitest from "vitest";

import * as State from "../../../extension/vscode_runtime/llm/state";

Vitest.describe("renderStatus", () => {
    Vitest.it("names the extension, not the model, in every state", () => {
        for (const phase of ["offline", "ready"] as const) {
            Vitest.expect(State.renderStatus(phase).text).toMatch(
                /^\$\(book\) Authorship: /,
            );
        }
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
        "never offers to start a server the extension does not start",
        () => {
            for (const phase of ["offline", "ready"] as const) {
                Vitest.expect(State.renderStatus(phase).tooltip).not.toMatch(
                    /click/i,
                );
            }
        },
    );
});
