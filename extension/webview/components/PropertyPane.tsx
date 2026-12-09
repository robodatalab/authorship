interface PropertyPaneProps {
    itemId: string;
    properties: Readonly<Record<string, string>>;
}

export function PropertyPane({ itemId, properties }: PropertyPaneProps) {
    const shownProperties = Object.entries(properties);
    return (
        <div itemScope itemID={itemId}>
            {shownProperties.map(([key, value]) => (
                <label key={key}>
                    {key}
                    <input itemProp={key} value={value} />
                </label>
            ))}
        </div>
    );
}
