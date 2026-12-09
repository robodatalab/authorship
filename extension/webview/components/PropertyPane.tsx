import type * as React from "react";

interface PropertyPaneProps {
    id: string;
    properties: Readonly<Record<string, string>>;
    onPropertyChanged?: (key: string, value: string) => void;
}

export function PropertyPane({
    id,
    properties,
    onPropertyChanged,
}: PropertyPaneProps) {
    function notifyPropertyChanged(
        changed: React.ChangeEvent<HTMLInputElement>,
    ): void {
        onPropertyChanged?.(changed.target.name, changed.target.value);
    }

    const shownProperties = Object.entries(properties);
    return (
        <form id={id}>
            {shownProperties.map(([key, value]) => (
                <label key={key}>
                    {key}
                    <input
                        name={key}
                        value={value}
                        onChange={notifyPropertyChanged}
                    />
                </label>
            ))}
        </form>
    );
}
