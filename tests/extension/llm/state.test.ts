import * as Vitest from "vitest";

import * as State from "../../../extension/vscode_runtime/llm/state";

Vitest.describe("renderStatus", () => {
    Vitest.it.each(["offline", "ready"] as const)(
        "names the extension, not the model, when %s",
        (phase) => {
            Vitest.expect(State.renderStatus(phase).text).toMatch(
                /^\$\(book\) Authorship: /,
            );
        },
    );

    Vitest.it(
        "reads as ok when working, rather than talking about the model",
        () => {
            Vitest.expect(State.renderStatus("ready").text).toBe(
                "$(book) Authorship: ok",
            );
        },
    );

    Vitest.it.each(["offline", "ready"] as const)(
        "never offers to start a server the extension does not start, when %s",
        (phase) => {
            Vitest.expect(State.renderStatus(phase).tooltip).not.toMatch(
                /click/i,
            );
        },
    );
});
