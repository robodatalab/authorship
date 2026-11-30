import type { PointerEvent as ReactPointerEvent, RefObject } from "react";

const NARROWEST_PANE_PX = 160;

interface AuthorFileEditorPaneSplitterProps {
    canvas: RefObject<HTMLDivElement | null>;
    onMetadataPaneResized: (width: number) => void;
}

export function AuthorFileEditorPaneSplitter({
    canvas,
    onMetadataPaneResized,
}: AuthorFileEditorPaneSplitterProps) {
    function resizeThePanesAsTheSplitterIsDragged(
        pressed: ReactPointerEvent<HTMLDivElement>,
    ): void {
        const canvasDrawn = canvas.current;
        if (!canvasDrawn) {
            return;
        }
        pressed.preventDefault();
        const canvasDrawnAt = canvasDrawn.getBoundingClientRect();
        const widest = canvasDrawnAt.width - NARROWEST_PANE_PX;
        const followThePointer = (moved: PointerEvent): void => {
            const reached = moved.clientX - canvasDrawnAt.left;
            const notNarrower = Math.max(reached, NARROWEST_PANE_PX);
            const width = Math.min(notNarrower, widest);
            onMetadataPaneResized(width);
        };
        const letGo = (): void => {
            document.removeEventListener("pointermove", followThePointer);
            document.removeEventListener("pointerup", letGo);
        };
        document.addEventListener("pointermove", followThePointer);
        document.addEventListener("pointerup", letGo);
    }

    return (
        <div
            className="author-file-editor-pane-splitter"
            role="separator"
            aria-orientation="vertical"
            aria-label="Drag to resize the metadata and manuscript panes"
            onPointerDown={resizeThePanesAsTheSplitterIsDragged}
        />
    );
}
