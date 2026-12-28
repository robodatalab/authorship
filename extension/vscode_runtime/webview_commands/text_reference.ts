export interface TextReferenceCommand {
    title: string;
    message: Record<string, unknown>;
}

export interface TextReferencePayload {
    title: string;
    description: string;
    command: TextReferenceCommand | null;
}

export interface TextReference {
    cellId: string;
    startCharacterOffsetInCell: number;
    endCharacterOffsetInCell: number;
    wordsInTheCell: string;
    isVisible: boolean;
    payload: TextReferencePayload | null;
}
