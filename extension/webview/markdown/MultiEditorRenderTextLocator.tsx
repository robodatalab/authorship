import * as React from "react";
import type * as MarkdownEditor from "./MarkdownEditor";

export interface IMultiEditorRenderTextLocator {
    locationOfRenderedText(
        editorId: string,
        from: number,
        to: number,
    ): MarkdownEditor.MarkdownEditorTextOnScreen | null;
}

const RenderedTextsContext = React.createContext<Map<
    string,
    MarkdownEditor.IRenderableText
> | null>(null);

interface MultiEditorRenderTextLocatorProps {
    children: React.ReactNode;
}

/**
 * Finds where text is drawn on screen in any of the markdown editors rendered
 * inside it.
 *
 * How to use it:
 *
 * 1. Render it around the editors. Every MarkdownEditor inside it that has an
 *    `id` can then be located; nothing else has to be done to the editors.
 *
 *        <MultiEditorRenderTextLocator>
 *            {editors}
 *        </MultiEditorRenderTextLocator>
 *
 * 2. In a component rendered inside it, find where characters `from`..`to` of
 *    an editor's markdown are drawn. `editorId` is the `id` of that
 *    MarkdownEditor:
 *
 *        const renderTextLocator = useMultiEditorRenderTextLocator();
 *
 *        const textLocation = renderTextLocator.locationOfRenderedText(
 *            editorId,
 *            from,
 *            to,
 *        );
 *
 *    `textLocation` holds the screen coordinates of the start and of the end
 *    of that text, or is `null` when no editor has that id or the text is not
 *    drawn. Ask from an effect or an event handler, once the editors are
 *    drawn.
 */
export function MultiEditorRenderTextLocator({
    children,
}: MultiEditorRenderTextLocatorProps) {
    const [renderedTexts] = React.useState(
        () => new Map<string, MarkdownEditor.IRenderableText>(),
    );

    return (
        <RenderedTextsContext.Provider value={renderedTexts}>
            {children}
        </RenderedTextsContext.Provider>
    );
}

export function useMultiEditorRenderTextLocator(): IMultiEditorRenderTextLocator {
    const renderedTexts = React.useContext(RenderedTextsContext);
    if (renderedTexts === null) {
        throw new Error(
            "useMultiEditorRenderTextLocator can be used only inside a MultiEditorRenderTextLocator",
        );
    }
    const renderTextLocator = React.useMemo<IMultiEditorRenderTextLocator>(
        () => ({
            locationOfRenderedText: (editorId, from, to) => {
                const renderedText = renderedTexts.get(editorId);
                const location =
                    renderedText?.locationOfRenderedText(from, to) ?? null;
                return location;
            },
        }),
        [renderedTexts],
    );
    return renderTextLocator;
}

export function useRegisterRenderedText(
    editorId: string | undefined,
    renderedText: MarkdownEditor.IRenderableText,
): void {
    const renderedTexts = React.useContext(RenderedTextsContext);

    React.useEffect(() => {
        if (renderedTexts === null || editorId === undefined) {
            return;
        }
        renderedTexts.set(editorId, renderedText);
        return () => {
            renderedTexts.delete(editorId);
        };
    }, [renderedTexts, editorId, renderedText]);
}
