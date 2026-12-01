import * as ReactDomClient from "react-dom/client";
import * as AuthorshipPanelCanvas from "./panel/AuthorshipPanelCanvas";
import type * as AuthorshipPanelServingStatus from "./panel/AuthorshipPanelServingStatus";
import type * as AuthorshipPanelAsyncJobs from "./panel/AuthorshipPanelAsyncJobs";

declare function acquireVsCodeApi(): {
    postMessage: AuthorshipPanelCanvas.SendMessagesToVscode;
};

interface WhatThePanelDraws {
    models?: AuthorshipPanelServingStatus.ModelServingStatus[] | null;
    jobs?: AuthorshipPanelAsyncJobs.AsyncJobStatus[] | null;
}

function processMessageFromVscode(
    message: MessageEvent,
    drawn: WhatThePanelDraws,
): boolean {
    if (message.data?.type === "models") {
        drawn.models = message.data.models as
            AuthorshipPanelServingStatus.ModelServingStatus[] | null;
    } else if (message.data?.type === "jobs") {
        drawn.jobs = message.data.jobs as
            AuthorshipPanelAsyncJobs.AsyncJobStatus[] | null;
    } else {
        return false;
    }
    return true;
}

function openTheAuthorshipPanel(): void {
    const sendMessagesToVscode: AuthorshipPanelCanvas.SendMessagesToVscode =
        acquireVsCodeApi().postMessage;
    const root = ReactDomClient.createRoot(
        document.getElementById("authorship-panel-root")!,
    );
    const drawn: WhatThePanelDraws = {};

    function drawThePanel(): void {
        root.render(
            <AuthorshipPanelCanvas.AuthorshipPanelCanvas
                models={drawn.models}
                jobs={drawn.jobs}
                sendMessagesToVscode={sendMessagesToVscode}
            />,
        );
    }

    window.addEventListener("message", (message: MessageEvent) => {
        if (processMessageFromVscode(message, drawn)) {
            drawThePanel();
        }
    });

    drawThePanel();
    // The host has nothing to push until we ask: a message it posted before this
    // script ran would simply be gone.
    sendMessagesToVscode({ type: "ready" });
}

openTheAuthorshipPanel();
