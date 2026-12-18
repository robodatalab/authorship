import * as Vitest from "vitest";

import * as Model from "../../../extension/vscode_runtime/settings/model";

Vitest.describe("where a workspace keeps its templates", () => {
    Vitest.afterEach(() => Model.useTemplates(Model.EMPTY_TEMPLATES));

    Vitest.it("keeps them beside the stories, in the workspace itself", () => {
        Vitest.expect(`${Model.SETTINGS_FOLDER}/${Model.SETTINGS_FILE}`).toBe(
            ".author/settings.json",
        );
    });
});

Vitest.describe("what Authorship starts a workspace with", () => {
    Vitest.afterEach(() => Model.useTemplates(Model.EMPTY_TEMPLATES));

    Vitest.it("has no words of its own for any of these pages", () => {
        Vitest.expect(Model.EMPTY_TEMPLATES).toEqual({
            disclaimer: { title: "", text: "" },
            about: {
                text: "",
                kdp: "",
                website: "",
                substack: "",
                portrait: "",
            },
            "title-page": { author: "", publisher: "" },
        });
    });

    Vitest.it(
        "names every page an author may fill in, so the file shows the shape of it",
        () => {
            Vitest.expect(Object.keys(Model.EMPTY_TEMPLATES)).toEqual([
                "disclaimer",
                "about",
                "title-page",
            ]);
        },
    );
});

Vitest.describe("readSettings — reading what the author wrote", () => {
    Vitest.afterEach(() => Model.useTemplates(Model.EMPTY_TEMPLATES));

    Vitest.it("takes what the file says", async () => {
        const written = await Model.readSettings(
            JSON.stringify({
                templates: {
                    disclaimer: {
                        title: "A Word Before",
                        file: "disclaimer.md",
                    },
                    about: {
                        file: "about.md",
                        kdp: "https://amazon.com/author/x",
                        website: "https://example.com",
                        substack: "https://x.substack.com",
                        portrait: "author.jpg",
                    },
                    "title-page": { author: "A. Writer", publisher: "Nobody" },
                },
            }),
            (fileName) => {
                const files = new Map([
                    ["disclaimer.md", "All of it invented."],
                    ["about.md", "Writes at night."],
                ]);
                return Promise.resolve(files.get(fileName) ?? "");
            },
        );
        Vitest.expect(written.disclaimer).toEqual({
            title: "A Word Before",
            text: "All of it invented.",
        });
        Vitest.expect(written.about.text).toBe("Writes at night.");
        Vitest.expect(written.about.portrait).toBe("author.jpg");
        Vitest.expect(written["title-page"].author).toBe("A. Writer");
    });

    Vitest.it(
        "reads the page out of the file the template names, whatever it is called",
        async () => {
            const written = await Model.readSettings(
                '{"templates": {"about": {"file": "pages/who I am.md"}}}',
                (fileName) => {
                    const files = new Map([
                        ["pages/who I am.md", "Writes at night."],
                    ]);
                    return Promise.resolve(files.get(fileName) ?? "");
                },
            );
            Vitest.expect(written.about.text).toBe("Writes at night.");
        },
    );

    Vitest.it(
        "takes what the file mentions and leaves the rest empty",
        async () => {
            const written = await Model.readSettings(
                '{"templates": {"disclaimer": {"title": "Warning"}}}',
                () => Promise.resolve(""),
            );
            Vitest.expect(written.disclaimer.title).toBe("Warning");
            Vitest.expect(written.disclaimer.text).toBe("");
            Vitest.expect(written.about).toEqual(Model.EMPTY_TEMPLATES.about);
        },
    );

    Vitest.it(
        "reads a page nobody has written yet as nothing said",
        async () => {
            const written = await Model.readSettings(
                '{"templates": {"about": {"file": "about.md"}}}',
                () => Promise.resolve(""),
            );
            Vitest.expect(written.about.text).toBe("");
        },
    );

    Vitest.it(
        "reads an empty file, and one with nothing of ours in it, as nothing said",
        async () => {
            Vitest.expect(
                await Model.readSettings("{}", () => Promise.resolve("")),
            ).toEqual(Model.EMPTY_TEMPLATES);
            Vitest.expect(
                await Model.readSettings('{"templates": {}}', () =>
                    Promise.resolve(""),
                ),
            ).toEqual(Model.EMPTY_TEMPLATES);
            Vitest.expect(
                await Model.readSettings('{"something": "else"}', () =>
                    Promise.resolve(""),
                ),
            ).toEqual(Model.EMPTY_TEMPLATES);
        },
    );

    Vitest.it(
        "ignores anything that is not text where text was expected",
        async () => {
            const written = await Model.readSettings(
                '{"templates": {"disclaimer": {"file": 12}, "about": ["not an object"]}}',
                () => Promise.resolve("never asked for"),
            );
            Vitest.expect(written.disclaimer.text).toBe("");
            Vitest.expect(written.about).toEqual(Model.EMPTY_TEMPLATES.about);
        },
    );

    Vitest.it(
        "refuses a file that is not JSON at all, rather than quietly ignoring it",
        async () => {
            await Vitest.expect(
                Model.readSettings("{ templates: ", () => Promise.resolve("")),
            ).rejects.toThrow();
        },
    );
});

Vitest.describe("BLANK_SETTINGS — what a workspace is started with", () => {
    Vitest.afterEach(() => Model.useTemplates(Model.EMPTY_TEMPLATES));

    Vitest.it(
        "is JSON a person can edit, and reads back as nothing said",
        async () => {
            Vitest.expect(
                Model.BLANK_SETTINGS.startsWith('{\n  "templates"'),
            ).toBe(true);
            Vitest.expect(Model.BLANK_SETTINGS.endsWith("\n")).toBe(true);
            Vitest.expect(
                await Model.readSettings(Model.BLANK_SETTINGS, () =>
                    Promise.resolve(""),
                ),
            ).toEqual(Model.EMPTY_TEMPLATES);
        },
    );

    Vitest.it("names the portrait an author page carries", () => {
        Vitest.expect(Model.BLANK_SETTINGS).toContain('"portrait": ""');
    });

    Vitest.it("names the markdown files those pages are written in", () => {
        Vitest.expect(Model.BLANK_SETTINGS).toContain(
            '"file": "disclaimer.md"',
        );
        Vitest.expect(Model.BLANK_SETTINGS).toContain('"file": "about.md"');
    });

    Vitest.it(
        'names the template "disclaimer", so the file shows what there is to change',
        () => {
            Vitest.expect(Model.BLANK_SETTINGS).toContain('"disclaimer"');
        },
    );

    Vitest.it(
        'names the template "about", so the file shows what there is to change',
        () => {
            Vitest.expect(Model.BLANK_SETTINGS).toContain('"about"');
        },
    );

    Vitest.it(
        'names the template "title-page", so the file shows what there is to change',
        () => {
            Vitest.expect(Model.BLANK_SETTINGS).toContain('"title-page"');
        },
    );
});

Vitest.describe("the templates in use", () => {
    Vitest.afterEach(() => Model.useTemplates(Model.EMPTY_TEMPLATES));

    Vitest.it("is nothing at all until a workspace says otherwise", () => {
        Vitest.expect(Model.templates()).toEqual(Model.EMPTY_TEMPLATES);
    });

    Vitest.it("is whatever was last read", async () => {
        Model.useTemplates(
            await Model.readSettings(
                '{"templates": {"about": {"file": "about.md"}}}',
                () => Promise.resolve("Writes at night."),
            ),
        );
        Vitest.expect(Model.templates().about.text).toBe("Writes at night.");
    });
});
