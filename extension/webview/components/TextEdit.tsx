import type * as React from "react";

interface TextEditProps {
    itemId: string;
    itemProp: string;
    text: string;
    onTextChanged?: (text: string) => void;
}

export function TextEdit({
    itemId,
    itemProp,
    text,
    onTextChanged,
}: TextEditProps) {
    function notifyTextChanged(
        changed: React.ChangeEvent<HTMLTextAreaElement>,
    ): void {
        onTextChanged?.(changed.target.value);
    }

    return (
        <div itemScope itemID={itemId}>
            <textarea
                itemProp={itemProp}
                value={text}
                onChange={notifyTextChanged}
            />
        </div>
    );
}
