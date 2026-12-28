import type * as ServerStatusBarItem from "../../async_jobs/server_status_bar_item";

export function renderStatus(
    phase: ServerStatusBarItem.ServerPhase,
): ServerStatusBarItem.StatusBarReading {
    switch (phase) {
        case "offline":
            return {
                text: "$(book) Authorship: offline",
                tooltip:
                    "No model server is answering. Start it from the debugger.",
            };
        case "ready":
            return {
                text: "$(book) Authorship: ok",
                tooltip: "The model is loaded and serving.",
            };
    }
}
