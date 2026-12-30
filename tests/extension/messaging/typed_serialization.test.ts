import * as Vitest from "vitest";

import * as TypedSerialization from "../../../extension/messaging/typed_serialization";

class FakeStory {
    constructor(private readonly text: string) {}

    static deserialize(text: string): FakeStory {
        return new FakeStory(text);
    }

    serialize(): string {
        return this.text;
    }
}

class FakeUnknownStory {}

Vitest.describe("typed serialization", () => {
    Vitest.beforeAll(() => {
        TypedSerialization.registerTypes("stories", { FakeStory });
    });

    Vitest.it("restores an instance of a class", () => {
        const story = new FakeStory("one two");

        const serializedStory = TypedSerialization.serializeValue(story);
        const message = JSON.stringify(serializedStory);
        const receivedStory = JSON.parse(message);
        const restoredStory =
            TypedSerialization.deserializeValue(receivedStory);

        Vitest.expect(restoredStory).toStrictEqual(new FakeStory("one two"));
    });

    Vitest.it("restores instances inside arrays and objects", () => {
        const shelf = {
            name: "Sea",
            stories: [new FakeStory("one"), new FakeStory("two")],
        };

        const serializedShelf = TypedSerialization.serializeValue(shelf);
        const message = JSON.stringify(serializedShelf);
        const receivedShelf = JSON.parse(message);
        const restoredShelf =
            TypedSerialization.deserializeValue(receivedShelf);

        Vitest.expect(restoredShelf).toStrictEqual({
            name: "Sea",
            stories: [new FakeStory("one"), new FakeStory("two")],
        });
    });

    Vitest.it("does not send an instance of an unknown class", () => {
        const story = new FakeUnknownStory();

        Vitest.expect(() => TypedSerialization.serializeValue(story)).toThrow(
            "FakeUnknownStory cannot be sent",
        );
    });
});
