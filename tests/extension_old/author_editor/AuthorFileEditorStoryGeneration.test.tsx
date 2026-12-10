import * as Vitest from "vitest";
import * as React from "react";
import * as ReactDomClient from "react-dom/client";

import * as AuthorFileEditorStoryGeneration from "../../../extension/webview/author_editor_old/AuthorFileEditorStoryGeneration";
import type * as StoryGeneration from "../../../extension/vscode_runtime/story_generation/story_generation";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const ASKS_FOR_THE_CONCEPTS: StoryGeneration.StoryGeneration = {
    running: false,
    progress: {
        steps: [
            {
                doing: "concept titles",
                done: 0,
                of: 0,
                seconds: 2,
                secondsPerItem: null,
                state: "done",
                steps: [],
            },
        ],
    },
    stages: [
        { name: "concept titles", done: false },
        { name: "concepts", done: false },
        { name: "plots", done: false },
    ],
    asked: {
        stage: "concept titles",
        shown: {
            kind: "command",
            cellKind: "salient-concept",
            commandName: "insertCell",
        },
    },
};

const ASKS_FOR_A_REVIEW: StoryGeneration.StoryGeneration = {
    running: false,
    progress: {
        steps: [
            {
                doing: "concepts",
                done: 1,
                of: 1,
                seconds: 9,
                secondsPerItem: 9,
                state: "done",
                steps: [],
            },
        ],
    },
    stages: [
        { name: "concept titles", done: true },
        { name: "concepts", done: false },
        { name: "plots", done: false },
    ],
    asked: {
        stage: "concepts",
        shown: { kind: "cells", cellKind: "salient-concept" },
    },
};

const WRITES: StoryGeneration.StoryGeneration = {
    running: true,
    progress: {
        steps: [
            {
                doing: "plots",
                done: 3,
                of: 15,
                seconds: 12,
                secondsPerItem: 4,
                state: "running",
                steps: [],
            },
        ],
    },
    stages: [
        { name: "concept titles", done: true },
        { name: "concepts", done: true },
        { name: "plots", done: false },
        { name: "mesh", done: false },
    ],
    asked: null,
};

const WRITES_THE_FIRST_STEP: StoryGeneration.StoryGeneration = {
    running: true,
    progress: {
        steps: [
            {
                doing: "plots",
                done: 0,
                of: 15,
                seconds: 3,
                secondsPerItem: null,
                state: "running",
                steps: [],
            },
        ],
    },
    stages: [
        { name: "concept titles", done: true },
        { name: "concepts", done: true },
        { name: "plots", done: false },
        { name: "mesh", done: false },
    ],
    asked: null,
};

const WRITES_QUICK_STEPS: StoryGeneration.StoryGeneration = {
    running: true,
    progress: {
        steps: [
            {
                doing: "plots",
                done: 3,
                of: 15,
                seconds: 1,
                secondsPerItem: 0.25,
                state: "running",
                steps: [],
            },
        ],
    },
    stages: [
        { name: "concept titles", done: true },
        { name: "concepts", done: true },
        { name: "plots", done: false },
        { name: "mesh", done: false },
    ],
    asked: null,
};

const PLAYS_THE_STORY: StoryGeneration.StoryGeneration = {
    running: true,
    progress: {
        steps: [
            {
                doing: "validity",
                done: 1,
                of: 4,
                seconds: 80,
                secondsPerItem: 80,
                state: "running",
                steps: [
                    {
                        doing: "Motherhood",
                        done: 200,
                        of: 200,
                        seconds: 80,
                        secondsPerItem: 0.4,
                        state: "done",
                        steps: [],
                    },
                    {
                        doing: "War",
                        done: 100,
                        of: 200,
                        seconds: 40,
                        secondsPerItem: 0.4,
                        state: "running",
                        steps: [],
                    },
                ],
            },
        ],
    },
    stages: [
        { name: "choices", done: true },
        { name: "validity", done: false },
    ],
    asked: null,
};

const LEFT_OFF: StoryGeneration.StoryGeneration = {
    running: false,
    progress: { steps: [] },
    stages: [
        { name: "concept titles", done: true },
        { name: "concepts", done: true },
        { name: "plots", done: false },
    ],
    asked: null,
};

Vitest.describe("the story generation under the main menu's tools", () => {
    let posted: unknown[];
    let container: HTMLElement;
    let root: ReactDomClient.Root;

    Vitest.afterEach(() => React.act(() => root.unmount()));

    async function mountTheStoryGeneration(
        storyGeneration: StoryGeneration.StoryGeneration | null,
        suggestionsLeft = 0,
    ): Promise<void> {
        posted = [];
        document.body.innerHTML = "";
        container = document.createElement("div");
        document.body.append(container);
        root = ReactDomClient.createRoot(container);
        await React.act(async () => {
            root.render(
                <AuthorFileEditorStoryGeneration.AuthorFileEditorStoryGeneration
                    storyGeneration={storyGeneration}
                    suggestionsLeft={suggestionsLeft}
                    sendMessagesToVscode={(message) => posted.push(message)}
                />,
            );
        });
    }

    Vitest.it("shows nothing while no story is being generated", async () => {
        await mountTheStoryGeneration(null);

        Vitest.expect(container.textContent).toBe("");
    });

    Vitest.it(
        "shows the stages finished, the one it is at and those to come",
        async () => {
            await mountTheStoryGeneration(WRITES);

            const [titles, concepts] = document.querySelectorAll(
                ".list-group-item-success",
            );
            const current = document.querySelector('[aria-current="step"]')!;
            const [mesh] = document.querySelectorAll(
                ".list-group-item.disabled",
            );
            Vitest.expect(titles.textContent).toBe("concept titles");
            Vitest.expect(concepts.textContent).toBe("concepts");
            Vitest.expect(current.textContent).toBe("plots");
            Vitest.expect(mesh.textContent).toBe("mesh");
        },
    );

    Vitest.it(
        "spins the icon of the stage it is at, while it works",
        async () => {
            await mountTheStoryGeneration(WRITES);

            const icon = document.querySelector('[aria-current="step"] i')!;
            Vitest.expect(icon.className).toBe(
                "codicon codicon-loading codicon-modifier-spin",
            );
        },
    );

    Vitest.it(
        "stills the icon of the stage it is at, while it waits for the author",
        async () => {
            await mountTheStoryGeneration(ASKS_FOR_A_REVIEW);

            const icon = document.querySelector('[aria-current="step"] i')!;
            Vitest.expect(icon.className).toBe("codicon codicon-circle-filled");
        },
    );

    Vitest.it("pauses the icon of the stage it left off at", async () => {
        await mountTheStoryGeneration(LEFT_OFF);

        const icon = document.querySelector('[aria-current="step"] i')!;
        Vitest.expect(icon.className).toBe("codicon codicon-debug-pause");
    });

    Vitest.it("says where it left off, for the author to resume", async () => {
        await mountTheStoryGeneration(LEFT_OFF);

        const status = document.querySelector(".hstack")!;
        Vitest.expect(status.textContent).toBe(
            "plots: left off hereResumeQuit",
        );
    });

    Vitest.it(
        "resuming generates the story again, from where it left off",
        async () => {
            await mountTheStoryGeneration(LEFT_OFF);
            const [resumeButton] = document.querySelectorAll("button");

            await React.act(async () => resumeButton.click());

            Vitest.expect(posted).toEqual([
                {
                    type: "invoke",
                    commandName: "generateStory",
                    commandArguments: {},
                },
            ]);
        },
    );

    Vitest.it(
        "shows how far along the stage it is at is in a bar, while it works",
        async () => {
            await mountTheStoryGeneration(WRITES);

            const status = document.querySelector(".hstack")!;
            const bar = status.querySelector<HTMLElement>(
                '[role="progressbar"]',
            )!;
            Vitest.expect([
                bar.getAttribute("aria-valuenow"),
                bar.style.width,
            ]).toEqual(["20", "20%"]);
        },
    );

    Vitest.it(
        "says, like tqdm, the steps done, the time taken and left, and the time a step takes",
        async () => {
            await mountTheStoryGeneration(WRITES);

            const status = document.querySelector(".hstack")!;
            Vitest.expect(status.textContent).toBe(
                "plots20%3/15 [00:12<00:48, 4.00s/it]Quit",
            );
        },
    );

    Vitest.it(
        "says the time left and the rate are unknown before the first step is done",
        async () => {
            await mountTheStoryGeneration(WRITES_THE_FIRST_STEP);

            const status = document.querySelector(".hstack")!;
            Vitest.expect(status.textContent).toBe(
                "plots0%0/15 [00:03<?, ?it/s]Quit",
            );
        },
    );

    Vitest.it(
        "says the rate in steps a second for steps quicker than a second",
        async () => {
            await mountTheStoryGeneration(WRITES_QUICK_STEPS);

            const status = document.querySelector(".hstack")!;
            Vitest.expect(status.textContent).toBe(
                "plots20%3/15 [00:01<00:03, 4.00it/s]Quit",
            );
        },
    );

    Vitest.it(
        "fills the bar with the work done in the step it is at, too",
        async () => {
            await mountTheStoryGeneration(PLAYS_THE_STORY);

            const bar = document.querySelector<HTMLElement>(
                '[role="progressbar"]',
            )!;
            Vitest.expect([
                bar.getAttribute("aria-valuenow"),
                bar.style.width,
            ]).toEqual(["37.5", "37.5%"]);
        },
    );

    Vitest.it(
        "leaves the work done in the step it is at out of the time left",
        async () => {
            await mountTheStoryGeneration(PLAYS_THE_STORY);

            const status = document.querySelector(".hstack")!;
            Vitest.expect(status.textContent).toBe(
                "validity38%1/4 [01:20<03:20, 80.00s/it]Quit",
            );
        },
    );

    Vitest.it(
        "names the stage that asks the author to use the command shown, then continue or reject",
        async () => {
            await mountTheStoryGeneration(ASKS_FOR_THE_CONCEPTS);

            const status = document.querySelector(".hstack")!;
            Vitest.expect(status.textContent).toBe(
                "concept titlesContinueRejectQuit",
            );
        },
    );

    Vitest.it(
        "says how many suggestions the stage made are left to review, greying out continuing until none is",
        async () => {
            await mountTheStoryGeneration(ASKS_FOR_A_REVIEW, 3);

            const status = document.querySelector(".hstack")!;
            const continueButton = [...status.querySelectorAll("button")].find(
                (button) => button.textContent === "Continue",
            )!;
            Vitest.expect([
                status.textContent,
                continueButton.disabled,
            ]).toEqual([
                "concepts: 3 suggestions left to reviewContinueRejectQuit",
                true,
            ]);
        },
    );

    Vitest.it(
        "lets the author continue once nothing is left to review",
        async () => {
            await mountTheStoryGeneration(ASKS_FOR_A_REVIEW, 0);

            const status = document.querySelector(".hstack")!;
            const continueButton = [...status.querySelectorAll("button")].find(
                (button) => button.textContent === "Continue",
            )!;
            Vitest.expect([
                status.textContent,
                continueButton.disabled,
            ]).toEqual([
                "concepts: nothing left to reviewContinueRejectQuit",
                false,
            ]);
        },
    );

    Vitest.it("continuing answers with an accept", async () => {
        await mountTheStoryGeneration(ASKS_FOR_THE_CONCEPTS);
        const [continueButton] = document.querySelectorAll("button");

        await React.act(async () => continueButton.click());

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "answerTheStoryGeneration",
                commandArguments: { verdict: "accept" },
            },
        ]);
    });

    Vitest.it("rejecting answers with a reject", async () => {
        await mountTheStoryGeneration(ASKS_FOR_A_REVIEW);
        const rejectButton = [...document.querySelectorAll("button")].find(
            (button) => button.textContent === "Reject",
        )!;

        await React.act(async () => rejectButton.click());

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "answerTheStoryGeneration",
                commandArguments: { verdict: "reject" },
            },
        ]);
    });

    Vitest.it.each([
        ["while a stage works", WRITES],
        ["while a stage asks for a review", ASKS_FOR_A_REVIEW],
        ["once it has left off", LEFT_OFF],
    ])("quits the generation altogether %s", async (_, storyGeneration) => {
        await mountTheStoryGeneration(storyGeneration);
        const quitButton = [...document.querySelectorAll("button")].find(
            (button) => button.textContent === "Quit",
        )!;

        await React.act(async () => quitButton.click());

        Vitest.expect(posted).toEqual([
            {
                type: "invoke",
                commandName: "quitTheStoryGeneration",
                commandArguments: {},
            },
        ]);
    });
});
