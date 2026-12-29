import * as Vitest from "vitest";

import * as FieldEdits from "../../../extension/field_binding/field_edits";

Vitest.describe("editOf", () => {
    class Cell {
        readonly id = "c1";
        readonly received: unknown[] = [];

        get overview(): unknown {
            return "before";
        }

        set overview(overview: unknown) {
            this.received.push(overview);
        }

        get words(): number {
            return 3;
        }
    }

    Vitest.it("runs the setter with the value a component reports", () => {
        const cell = new Cell();

        const edit = FieldEdits.editOf(cell, "overview");
        edit?.("after");

        Vitest.expect(cell.received).toEqual(["after"]);
    });

    Vitest.it("runs the setter with the text of a form field", () => {
        const cell = new Cell();
        const input = document.createElement("input");
        input.value = "typed";

        const edit = FieldEdits.editOf(cell, "overview");
        edit?.({ target: input });

        Vitest.expect(cell.received).toEqual(["typed"]);
    });

    Vitest.it("runs the setter with the state of a checkbox", () => {
        const cell = new Cell();
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = true;

        const edit = FieldEdits.editOf(cell, "overview");
        edit?.({ target: checkbox });

        Vitest.expect(cell.received).toEqual([true]);
    });

    Vitest.it("gives nothing for a field without a setter", () => {
        const cell = new Cell();

        Vitest.expect(FieldEdits.editOf(cell, "words")).toBeUndefined();
        Vitest.expect(FieldEdits.editOf(cell, "id")).toBeUndefined();
    });
});
