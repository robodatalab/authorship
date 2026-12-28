import type * as JobProgressTracker from "./job_progress_tracker";
import type * as ServerConnection from "./server_connection";

const MILLISECONDS_BETWEEN_POLLS = 400;

export interface ServerJob {
    running: boolean;
    error: string | null;
    progress: number;
}

export class AsyncJobs {
    constructor(
        private readonly server: ServerConnection.ServerConnection,
        private readonly progressTracker: JobProgressTracker.JobProgressTracker,
    ) {}

    async startJob(route: string, requestBody: unknown): Promise<string> {
        const startedJob = await this.server.fetch<{ id: string }>(
            route,
            requestBody,
        );
        return startedJob.id;
    }

    async cancelJob(path: string, jobId: string): Promise<void> {
        await this.server.fetch("/jobs/cancel", { path, id: jobId });
    }

    async awaitJob<Job extends ServerJob>(
        route: string,
        jobId: string,
        references: string | null,
        whileTheJobRuns: (job: Job) => void = () => undefined,
    ): Promise<Job> {
        this.progressTracker.updateJob(jobId, {
            references,
            progress: 0,
            messages: [],
        });
        for (;;) {
            await new Promise((wake) =>
                setTimeout(wake, MILLISECONDS_BETWEEN_POLLS),
            );
            let job: Job;
            try {
                job = await this.server.fetch<Job>(
                    `${route}?id=${encodeURIComponent(jobId)}`,
                );
            } catch {
                continue;
            }
            if (job.error) {
                this.progressTracker.updateJob(jobId, {
                    references,
                    progress: job.progress,
                    messages: [job.error],
                });
                throw new Error(job.error);
            }
            if (!job.running) {
                this.progressTracker.removeJob(jobId);
                return job;
            }
            this.progressTracker.updateJob(jobId, {
                references,
                progress: job.progress,
                messages: [],
            });
            whileTheJobRuns(job);
        }
    }
}
