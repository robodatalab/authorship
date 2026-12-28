import * as Vitest from "vitest";

import * as Storydoc from "authordoc/storydoc";
import * as AuthordocMarkdownConverter from "../../../extension/vscode_runtime/authordoc_extensions/authordoc_markdown_converter";

Vitest.describe("toMarkdown", () => {
    Vitest.it("writes the headings and the prose of a document", () => {
        const document = Storydoc.Document.deserialize(
            `<!-- cell: title-page id="t1" title="The Door" -->

<!-- cell: chapter id="h1" title="One" -->

<!-- cell: markdown id="c1" -->

She saw the door.
`,
        );

        const markdown = AuthordocMarkdownConverter.toMarkdown(document.cells);

        Vitest.expect(markdown).toBe(
            "# The Door\n\n### One\n\nShe saw the door.\n",
        );
    });
});

Vitest.describe("fromMarkdown", () => {
    Vitest.it("reads headings and prose into a document", () => {
        const text = AuthordocMarkdownConverter.fromMarkdown(
            "# The Door\n\n### One\n\nShe saw the door.\n",
        );

        const document = Storydoc.Document.deserialize(text);
        const markdown = AuthordocMarkdownConverter.toMarkdown(document.cells);
        Vitest.expect(document.cells).toHaveLength(3);
        Vitest.expect(markdown).toBe(
            "# The Door\n\n### One\n\nShe saw the door.\n",
        );
    });
});
