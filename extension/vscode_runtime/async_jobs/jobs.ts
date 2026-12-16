import * as Fetch from "../server/fetch";
import * as AsyncJobProgressTracker from "./async_job_progress_tracker";

const MILLISECONDS_BETWEEN_POLLS = 400;

export interface ServerJob {
    running: boolean;
    error: string | null;
    progress: number;
}

export async function startServerJob(
    route: string,
    requestBody: unknown,
): Promise<string> {
    return (await Fetch.fetchFromServer<{ id: string }>(route, requestBody)).id;
}

export async function cancelServerJob(
    path: string,
    jobId: string,
): Promise<void> {
    await Fetch.fetchFromServer("/jobs/cancel", { path, id: jobId });
}

export async function awaitServerJob<Job extends ServerJob>(
    route: string,
    jobId: string,
    references: string | null,
    whileTheJobRuns: (job: Job) => void = () => undefined,
): Promise<Job> {
    const tracker = AsyncJobProgressTracker.AsyncJobProgressTracker.getInstance();
    tracker.updateJob(jobId, { references, progress: 0, messages: [] });
    for (;;) {
        await new Promise((wake) =>
            setTimeout(wake, MILLISECONDS_BETWEEN_POLLS),
        );
        let job: Job;
        try {
            job = await Fetch.fetchFromServer<Job>(
                `${route}?id=${encodeURIComponent(jobId)}`,
            );
        } catch {
            continue;
        }
        if (job.error) {
            tracker.updateJob(jobId, {
                references,
                progress: job.progress,
                messages: [job.error],
            });
            throw new Error(job.error);
        }
        if (!job.running) {
            tracker.removeJob(jobId);
            return job;
        }
        tracker.updateJob(jobId, {
            references,
            progress: job.progress,
            messages: [],
        });
        whileTheJobRuns(job);
    }
}
