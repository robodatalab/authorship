import type * as React from "react";

interface PropertyPaneProps {
    itemId: string;
    properties: Readonly<Record<string, string>>;
    onPropertyChanged?: (key: string, value: string) => void;
}

export function PropertyPane({
    itemId,
    properties,
    onPropertyChanged,
}: PropertyPaneProps) {
    function notifyPropertyChanged(
        key: string,
        changed: React.ChangeEvent<HTMLInputElement>,
    ): void {
        onPropertyChanged?.(key, changed.target.value);
    }

    const shownProperties = Object.entries(properties);
    return (
        <div itemScope itemID={itemId}>
            {shownProperties.map(([key, value]) => (
                <label key={key}>
                    {key}
                    <input
                        itemProp={key}
                        value={value}
                        onChange={(changed) =>
                            notifyPropertyChanged(key, changed)
                        }
                    />
                </label>
            ))}
        </div>
    );
}
