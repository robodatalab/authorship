import * as ReactBootstrap from "react-bootstrap";
import type * as AuthorshipPanelCanvas from "./AuthorshipPanelCanvas";

export interface AsyncJobStatus {
    id: string;
    kind: string;
    /** What the server keys the job by, and what stopping it names. */
    path: string;
    /** The same file, said short enough for the panel. */
    name: string;
    status: string;
    secondsRunning: number;
}

interface AuthorshipPanelAsyncJobsProps {
    jobs: AsyncJobStatus[] | null;
    sendMessagesToVscode: AuthorshipPanelCanvas.SendMessagesToVscode;
}

/** null means the server did not answer; a list is the work it has in hand. */
export function AuthorshipPanelAsyncJobs({
    jobs,
    sendMessagesToVscode,
}: AuthorshipPanelAsyncJobsProps) {
    if (jobs === null) {
        return (
            <ReactBootstrap.Alert variant="danger" className="m-2">
                Model server offline
            </ReactBootstrap.Alert>
        );
    }
    if (jobs.length === 0) {
        return (
            <ReactBootstrap.Alert variant="secondary" className="m-2">
                Nothing queued
            </ReactBootstrap.Alert>
        );
    }

    return (
        <ReactBootstrap.ListGroup variant="flush">
            {jobs.map((job) => (
                <ReactBootstrap.ListGroup.Item
                    key={job.path}
                    className="d-flex align-items-center gap-2"
                    title={job.name}
                >
                    <span>{job.kind}</span>
                    <span className="text-truncate text-secondary me-auto">
                        {job.name}
                    </span>
                    <ReactBootstrap.Badge
                        bg={job.status === "running" ? "success" : "secondary"}
                        title={job.status}
                    >
                        {timeElapsed(job.secondsRunning)}
                    </ReactBootstrap.Badge>
                    <ReactBootstrap.Button
                        size="sm"
                        variant="outline-secondary"
                        title={`Stop this ${job.kind}`}
                        aria-label={`Stop this ${job.kind}`}
                        onClick={() =>
                            sendMessagesToVscode({
                                type: "stopJob",
                                path: job.path,
                                id: job.id,
                            })
                        }
                    >
                        <i className="codicon codicon-debug-stop" />
                    </ReactBootstrap.Button>
                </ReactBootstrap.ListGroup.Item>
            ))}
        </ReactBootstrap.ListGroup>
    );
}

function timeElapsed(secondsSoFar: number): string {
    const seconds = Math.max(0, Math.round(secondsSoFar));
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    if (hours > 0) {
        return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`;
    }
    if (minutes > 0) {
        return `${minutes}m ${String(seconds % 60).padStart(2, "0")}s`;
    }
    return `${seconds}s`;
}
