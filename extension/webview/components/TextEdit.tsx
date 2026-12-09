interface TextEditProps {
    itemId: string;
    itemProp: string;
    text: string;
}

export function TextEdit({ itemId, itemProp, text }: TextEditProps) {
    return (
        <div itemScope itemID={itemId}>
            <textarea itemProp={itemProp} value={text} />
        </div>
    );
}
