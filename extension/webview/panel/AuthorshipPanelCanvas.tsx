import * as ReactBootstrap from "react-bootstrap";
import * as AuthorshipPanelServingStatus from "./AuthorshipPanelServingStatus";
import * as AuthorshipPanelAsyncJobs from "./AuthorshipPanelAsyncJobs";
import "./AuthorshipPanelCanvas.css";

export type SendMessagesToVscode = (message: unknown) => void;

interface AuthorshipPanelTab {
    label: string;
    iconClassName: string;
}

const SERVING_STATUS_TAB: AuthorshipPanelTab = {
    label: "Serving Status",
    iconClassName: "codicon codicon-server-process",
};
const JOBS_STATUS_TAB: AuthorshipPanelTab = {
    label: "Jobs Status",
    iconClassName: "codicon codicon-tasklist",
};

interface AuthorshipPanelCanvasProps {
    models?: AuthorshipPanelServingStatus.ModelServingStatus[] | null;
    jobs?: AuthorshipPanelAsyncJobs.AsyncJobStatus[] | null;
    sendMessagesToVscode: SendMessagesToVscode;
}

export function AuthorshipPanelCanvas({
    models,
    jobs,
    sendMessagesToVscode,
}: AuthorshipPanelCanvasProps) {
    return (
        <ReactBootstrap.Tabs
            id="authorship-panel"
            defaultActiveKey={JOBS_STATUS_TAB.label}
            transition={false}
            mountOnEnter={true}
            unmountOnExit={true}
        >
            <ReactBootstrap.Tab
                eventKey={JOBS_STATUS_TAB.label}
                title={<i className={JOBS_STATUS_TAB.iconClassName} />}
                tabAttrs={{
                    title: JOBS_STATUS_TAB.label,
                    "aria-label": JOBS_STATUS_TAB.label,
                }}
            >
                {jobs !== undefined && (
                    <AuthorshipPanelAsyncJobs.AuthorshipPanelAsyncJobs
                        jobs={jobs}
                        sendMessagesToVscode={sendMessagesToVscode}
                    />
                )}
            </ReactBootstrap.Tab>
            <ReactBootstrap.Tab
                eventKey={SERVING_STATUS_TAB.label}
                title={<i className={SERVING_STATUS_TAB.iconClassName} />}
                tabAttrs={{
                    title: SERVING_STATUS_TAB.label,
                    "aria-label": SERVING_STATUS_TAB.label,
                }}
            >
                {models !== undefined && (
                    <AuthorshipPanelServingStatus.AuthorshipPanelServingStatus
                        models={models}
                    />
                )}
            </ReactBootstrap.Tab>
        </ReactBootstrap.Tabs>
    );
}
