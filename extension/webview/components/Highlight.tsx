import * as React from "react";
import "./Highlight.css";
import type * as TextReferencesSynchronizer from "../../vscode_runtime/representation_synchronizers/text_references_synchronizer";

interface TextRectangle {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

type TextLocator = (
    startCharacterOffset: number,
    endCharacterOffset: number,
) => TextRectangle[];

interface HighlightProps {
    id?: string;
    highlight: TextReferencesSynchronizer.TextReference;
}

export function Highlight({ id, highlight }: HighlightProps) {
    const [textRectangles, setTextRectangles] = React.useState<TextRectangle[]>(
        [],
    );

    React.useLayoutEffect(() => {
        const updateTextRectanglesOnHighightsChange = (): void => {
            const rectanglesOnScreen = highlight.isVisible
                ? rectanglesOfHighlightedText(highlight)
                : [];
            setTextRectangles(rectanglesOnScreen);
        };
        updateTextRectanglesOnHighightsChange();
        const pageObserver = new MutationObserver(
            updateTextRectanglesOnHighightsChange,
        );
        pageObserver.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
        });
        window.addEventListener(
            "scroll",
            updateTextRectanglesOnHighightsChange,
            true,
        );
        window.addEventListener(
            "resize",
            updateTextRectanglesOnHighightsChange,
        );
        return () => {
            pageObserver.disconnect();
            window.removeEventListener(
                "scroll",
                updateTextRectanglesOnHighightsChange,
                true,
            );
            window.removeEventListener(
                "resize",
                updateTextRectanglesOnHighightsChange,
            );
        };
    }, [highlight]);

    return (
        <div id={id}>
            {textRectangles.map((rectangle, rectangleIndex) => (
                <div
                    key={rectangleIndex}
                    className="highlight-rectangle"
                    style={{
                        left: rectangle.left,
                        top: rectangle.top,
                        width: rectangle.right - rectangle.left,
                        height: rectangle.bottom - rectangle.top,
                    }}
                />
            ))}
        </div>
    );
}

function rectanglesOfHighlightedText(
    highlight: TextReferencesSynchronizer.TextReference,
): TextRectangle[] {
    const cellElements = document.querySelectorAll(
        `[data-owner="cellid-${highlight.cellId}"]`,
    );
    const markdownElements = [...cellElements].flatMap((cellElement) => [
        ...cellElement.querySelectorAll('[data-owner="markdown"]'),
    ]);
    const textRectangles = markdownElements.flatMap((markdownElement) => {
        const textLocatorElement = markdownElement.querySelector(
            "[data-text-locator]",
        );
        const rectanglesOfTheText =
            textLocatorElement === null
                ? rectanglesOfCharacters(
                      markdownElement,
                      highlight.startCharacterOffsetInCell,
                      highlight.endCharacterOffsetInCell,
                  )
                : rectanglesFromTextLocator(
                      textLocatorElement,
                      highlight.startCharacterOffsetInCell,
                      highlight.endCharacterOffsetInCell,
                  );
        return rectanglesOfTheText;
    });
    return textRectangles;
}

function rectanglesFromTextLocator(
    textLocatorElement: Element,
    startCharacterOffset: number,
    endCharacterOffset: number,
): TextRectangle[] {
    const textLocatorName =
        textLocatorElement.getAttribute("data-text-locator")!;
    const textLocators = textLocatorElement as unknown as Record<
        string,
        TextLocator
    >;
    const textLocator = textLocators[textLocatorName];
    const textRectangles = textLocator(
        startCharacterOffset,
        endCharacterOffset,
    );
    return textRectangles;
}

function rectanglesOfCharacters(
    element: Element,
    startCharacterOffset: number,
    endCharacterOffset: number,
): TextRectangle[] {
    const textNodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const textRange = document.createRange();
    let charactersBefore = 0;
    let hasStarted = false;
    for (
        let textNode = textNodes.nextNode();
        textNode !== null;
        textNode = textNodes.nextNode()
    ) {
        const charactersAfter =
            charactersBefore + (textNode.textContent ?? "").length;
        if (!hasStarted && startCharacterOffset < charactersAfter) {
            textRange.setStart(
                textNode,
                startCharacterOffset - charactersBefore,
            );
            hasStarted = true;
        }
        if (hasStarted && endCharacterOffset <= charactersAfter) {
            textRange.setEnd(textNode, endCharacterOffset - charactersBefore);
            const textRectangles = [...textRange.getClientRects()];
            return textRectangles;
        }
        charactersBefore = charactersAfter;
    }
    return [];
}
