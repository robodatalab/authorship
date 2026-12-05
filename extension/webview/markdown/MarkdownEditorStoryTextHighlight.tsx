export const STORY_TEXT_HIGHLIGHT_COLORS_THE_STYLESHEET_DEFINES = 6;

export interface MarkdownEditorStoryTextHighlight {
    startCharacterOffsetInCell: number;
    endCharacterOffsetInCell: number;
    highlightColor: number;
    emphasized: boolean;
}
