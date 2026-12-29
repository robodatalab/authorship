import * as Vitest from "vitest";

import * as ConnectFields from "../../../extension/field_binding/connect_fields";

Vitest.describe("connectFields", () => {
    Vitest.it(
        "connects a field given to an editable prop with its setter",
        () => {
            const connected = ConnectFields.connectFields(
                `const a = <Editor markdown={cell.overview} />;`,
            );

            Vitest.expect(connected).toContain(
                `const a = <Editor markdown={cell.overview} onChanged={FieldEdits.editOf(cell, "overview")} />;`,
            );
        },
    );

    Vitest.it("keeps the callback a renderer gives itself", () => {
        const source = `const a = <Editor markdown={cell.overview} onChanged={save} />;`;

        const connected = ConnectFields.connectFields(source);

        Vitest.expect(connected).toBe(source);
    });

    Vitest.it("leaves other props and plain values alone", () => {
        const source = `const a = <Card title={cell.title}><Input value={title} /><Input value="x" /></Card>;`;

        const connected = ConnectFields.connectFields(source);

        Vitest.expect(connected).toBe(source);
    });

    Vitest.it("connects several fields without moving a line", () => {
        const connected = ConnectFields.connectFields(
            `const a = (\n<Card>\n<Input value={cell.title} />\n<Editor markdown={cell.plot.overview} />\n</Card>);`,
        );

        const lines = connected.split("\n");
        Vitest.expect(lines[2]).toBe(
            `<Input value={cell.title} onChange={FieldEdits.editOf(cell, "title")} />`,
        );
        Vitest.expect(lines[3]).toBe(
            `<Editor markdown={cell.plot.overview} onChanged={FieldEdits.editOf(cell.plot, "overview")} />`,
        );
    });

    Vitest.it("keeps the object of a method given to a button", () => {
        const connected = ConnectFields.connectFields(
            `const a = <Button onClick={concept.remove} />;`,
        );

        Vitest.expect(connected).toContain(
            `const a = <Button onClick={concept.remove?.bind(concept)} />;`,
        );
    });
});
