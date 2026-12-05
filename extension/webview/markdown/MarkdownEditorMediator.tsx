import * as React from "react";

interface MarkdownEditorBeingEdited {
    editorBeingEdited: string | null;
    editMarkdownEditor: (editorId: string | null) => void;
}

const MarkdownEditorBeingEditedContext =
    React.createContext<MarkdownEditorBeingEdited | null>(null);

export interface MarkdownEditorTextEdge {
    x: number;
    top: number;
    bottom: number;
}

export interface MarkdownEditorTextOnScreen {
    startsAt: MarkdownEditorTextEdge;
    endsAt: MarkdownEditorTextEdge;
}

export interface ComponentWithTextLocation {
    locationOfRenderedText(
        from: number,
        to: number,
    ): MarkdownEditorTextOnScreen | null;
}

export interface ComponentWithCellTextLocation {
    locationOfRenderedText(
        editorId: string,
        from: number,
        to: number,
    ): MarkdownEditorTextOnScreen | null;
}

interface MarkdownEditorsDrawn extends ComponentWithCellTextLocation {
    createTextLocationRef: (
        editorId: string,
    ) => (component: ComponentWithTextLocation | null) => void;
}

const MarkdownEditorsDrawnContext =
    React.createContext<MarkdownEditorsDrawn | null>(null);

const TimesTheMarkdownEditorsWereDrawnContext = React.createContext(0);

export function MarkdownEditorMediator({
    children,
    onEditingTheCell,
    ref,
}: {
    children: React.ReactNode;
    onEditingTheCell: (cellId: string | null) => void;
    ref?: React.Ref<ComponentWithCellTextLocation>;
}) {
    const [editorBeingEdited, editMarkdownEditor] = React.useState<
        string | null
    >(null);
    const sayWhichCellIsBeingEdited = React.useRef(onEditingTheCell);
    sayWhichCellIsBeingEdited.current = onEditingTheCell;
    const theCellTheHostWasTold = React.useRef<string | null>(null);
    const componentsWithTextLocation = React.useRef(
        new Map<string, ComponentWithTextLocation>(),
    );
    const [timesTheEditorsWereDrawn, countADrawing] = React.useState(0);
    const beingEdited = React.useMemo(
        () => ({ editorBeingEdited, editMarkdownEditor }),
        [editorBeingEdited],
    );
    const editorsDrawn = React.useMemo<MarkdownEditorsDrawn>(
        () => ({
            createTextLocationRef: (editorId) => (component) => {
                if (component) {
                    componentsWithTextLocation.current.set(editorId, component);
                } else {
                    componentsWithTextLocation.current.delete(editorId);
                }
                countADrawing((times) => times + 1);
            },
            locationOfRenderedText: (editorId, from, to) => {
                const component =
                    componentsWithTextLocation.current.get(editorId);
                const location =
                    component?.locationOfRenderedText(from, to) ?? null;
                return location;
            },
        }),
        [],
    );
    React.useImperativeHandle(
        ref,
        () => ({ locationOfRenderedText: editorsDrawn.locationOfRenderedText }),
        [editorsDrawn],
    );

    React.useEffect(() => {
        if (theCellTheHostWasTold.current === editorBeingEdited) {
            return;
        }
        theCellTheHostWasTold.current = editorBeingEdited;
        sayWhichCellIsBeingEdited.current(editorBeingEdited);
    }, [editorBeingEdited]);

    return (
        <MarkdownEditorBeingEditedContext.Provider value={beingEdited}>
            <MarkdownEditorsDrawnContext.Provider value={editorsDrawn}>
                <TimesTheMarkdownEditorsWereDrawnContext.Provider
                    value={timesTheEditorsWereDrawn}
                >
                    {children}
                </TimesTheMarkdownEditorsWereDrawnContext.Provider>
            </MarkdownEditorsDrawnContext.Provider>
        </MarkdownEditorBeingEditedContext.Provider>
    );
}

export function useMarkdownEditorsDrawn(): MarkdownEditorsDrawn {
    const editorsDrawn = React.useContext(MarkdownEditorsDrawnContext);
    if (!editorsDrawn) {
        throw new Error(
            "A MarkdownEditor can only be rendered inside a MarkdownEditorMediator.",
        );
    }
    return editorsDrawn;
}

export function useWhereTheMarkdownEditorsDrawTheirText(): {
    whereTheTextIsDrawn: MarkdownEditorsDrawn["locationOfRenderedText"];
    timesTheEditorsWereDrawn: number;
} {
    const editorsDrawn = useMarkdownEditorsDrawn();
    const timesTheEditorsWereDrawn = React.useContext(
        TimesTheMarkdownEditorsWereDrawnContext,
    );
    return {
        whereTheTextIsDrawn: editorsDrawn.locationOfRenderedText,
        timesTheEditorsWereDrawn,
    };
}

export function useMarkdownEditorBeingEdited(editorId: string) {
    const mediator = React.useContext(MarkdownEditorBeingEditedContext);
    if (!mediator) {
        throw new Error(
            "A MarkdownEditor can only be rendered inside a MarkdownEditorMediator.",
        );
    }
    return {
        isEditing: mediator.editorBeingEdited === editorId,
        beginEditing: () => mediator.editMarkdownEditor(editorId),
        finishEditing: () => mediator.editMarkdownEditor(null),
    };
}
