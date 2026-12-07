import * as React from "react";

interface ActiveMarkdownEditor {
    activeEditorId: string | null;
    activateEditor: (editorId: string) => void;
}

const ActiveMarkdownEditorContext =
    React.createContext<ActiveMarkdownEditor | null>(null);

interface SingleActiveMarkdownEditorControllerProps {
    children: React.ReactNode;
}

/**
 * Keeps at most one markdown editor active (open for typing) among all the
 * editors rendered inside it.
 *
 * How to use it:
 *
 *        <SingleActiveMarkdownEditorController>
 *            {editors}
 *        </SingleActiveMarkdownEditorController>
 */
export function SingleActiveMarkdownEditorController({
    children,
}: SingleActiveMarkdownEditorControllerProps) {
    const [activeEditorId, activateEditor] = React.useState<string | null>(
        null,
    );
    const activeMarkdownEditor = React.useMemo(
        () => ({ activeEditorId, activateEditor }),
        [activeEditorId],
    );

    return (
        <ActiveMarkdownEditorContext.Provider value={activeMarkdownEditor}>
            {children}
        </ActiveMarkdownEditorContext.Provider>
    );
}

export function useSingleActiveMarkdownEditorController(
    isDisabled: boolean,
    setDisabled: (disabled: boolean) => void,
): void {
    const editorId = React.useId();
    const activeMarkdownEditor = React.useContext(ActiveMarkdownEditorContext);
    const activeEditorId = activeMarkdownEditor?.activeEditorId ?? null;

    React.useEffect(() => {
        if (!isDisabled) {
            activeMarkdownEditor?.activateEditor(editorId);
        }
    }, [isDisabled]);

    React.useEffect(() => {
        if (activeEditorId !== null && activeEditorId !== editorId) {
            setDisabled(true);
        }
    }, [activeEditorId]);
}
