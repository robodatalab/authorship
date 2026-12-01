import * as Vitest from "vitest";
import { vi } from "vitest";

import * as ReviewTheSuggestion from "../../../extension/vscode_runtime/runtime_commands/review_the_suggestion";
import * as Vscode from "../vscode";
import * as OpenStory from "./open_story";

const THE_STORY_WITH_TWO_SUGGESTIONS = `
<!-- cell: markdown id="c1" -->

She saw the door.

<!-- suggestion: id="c1" -->
<!-- change: text from="16" removed="" written=" at last" -->

<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- suggestion: id="c2" -->
<!-- change: text from="17" removed="" written=" twice" -->
`;

Vitest.beforeEach(OpenStory.forgetWhatTheEditorDid);
Vitest.afterEach(() => vi.unstubAllGlobals());

Vitest.describe(
    "ReviewTheSuggestionCommand — answers for the suggestion on one cell, and saves the story",
    () => {
        Vitest.it.each([
            [
                "accepting patches the cell with the suggestion's diff, and drops the suggestion",
                "accept",
                `<!-- cell: markdown id="c1" -->

She saw the door at last.

<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- suggestion: id="c2" -->
<!-- change: text from="17" removed="" written=" twice" -->
`,
            ],
            [
                "rejecting drops the suggestion, leaving the cell as it is",
                "reject",
                `<!-- cell: markdown id="c1" -->

She saw the door.

<!-- cell: markdown id="c2" -->

He heard the bell.

<!-- suggestion: id="c2" -->
<!-- change: text from="17" removed="" written=" twice" -->
`,
            ],
        ])("%s", async (_, verdict, expected) => {
            const session = OpenStory.openStory(THE_STORY_WITH_TWO_SUGGESTIONS);

            await ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize({
                cellId: "c1",
                verdict,
            }).invoke(session);

            Vitest.expect(Vscode.files.get(OpenStory.STORY_FILE)).toBe(
                expected,
            );
        });

        Vitest.it("tells the page the suggestions left", async () => {
            const session = OpenStory.openStory(THE_STORY_WITH_TWO_SUGGESTIONS);

            await ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize({
                cellId: "c1",
                verdict: "reject",
            }).invoke(session);

            Vitest.expect(OpenStory.sentToThePage).toContainEqual({
                type: "setSuggestions",
                suggestions:
                    '<!-- suggestion: id="c2" -->\n<!-- change: text from="17" removed="" written=" twice" -->\n',
            });
        });

        Vitest.it(
            "sends the page the cell as it stands once its suggestion is rejected",
            async () => {
                const session = OpenStory.openStory(
                    THE_STORY_WITH_TWO_SUGGESTIONS,
                );

                await ReviewTheSuggestion.ReviewTheSuggestionCommand.deserialize(
                    {
                        cellId: "c1",
                        verdict: "reject",
                    },
                ).invoke(session);

                Vitest.expect(OpenStory.sentToThePage).toContainEqual({
                    type: "updateCells",
                    cells: [
                        '<!-- cell: markdown id="c1" -->\n\nShe saw the door.\n',
                    ],
                    cellsThePageTyped: [],
                });
            },
        );

        Vitest.it(
            "sends the page every cell as its suggestion makes it",
            () => {
                const session = OpenStory.openStory(
                    THE_STORY_WITH_TWO_SUGGESTIONS,
                );

                session.sendDocument();

                Vitest.expect(OpenStory.sentToThePage[0]).toEqual({
                    type: "setAllCells",
                    cells: [
                        '<!-- cell: markdown id="c1" -->\n\nShe saw the door at last.\n',
                        '<!-- cell: markdown id="c2" -->\n\nHe heard the bell twice.\n',
                    ],
                });
            },
        );
    },
);
