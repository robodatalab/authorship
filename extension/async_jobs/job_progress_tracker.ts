export interface JobProgress {
    references: string | null;
    progress: number;
    messages: string[];
}

export interface JobProgressTracker {
    updateJob(jobId: string, jobProgress: JobProgress): void;
    removeJob(jobId: string): void;
}
