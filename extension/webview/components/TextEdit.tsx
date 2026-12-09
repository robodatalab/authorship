import type * as React from "react";

interface TextEditProps {
    id: string;
    text: string;
    onTextChanged?: (text: string) => void;
}

export function TextEdit({ id, text, onTextChanged }: TextEditProps) {
    function notifyTextChanged(
        changed: React.ChangeEvent<HTMLTextAreaElement>,
    ): void {
        onTextChanged?.(changed.target.value);
    }

    return <textarea id={id} value={text} onChange={notifyTextChanged} />;
}
