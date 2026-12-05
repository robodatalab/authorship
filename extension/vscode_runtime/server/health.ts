import * as Fetch from "./fetch";

const MILLISECONDS_BEFORE_A_PROBE_TIMES_OUT = 1_000;
const MILLISECONDS_BEFORE_A_HEALTH_READING_TIMES_OUT = 10_000;

export async function somethingIsAnsweringOnTheServerPort(): Promise<boolean> {
    try {
        await Fetch.fetchFromServer<unknown>(
            "/health",
            undefined,
            MILLISECONDS_BEFORE_A_PROBE_TIMES_OUT,
        );
        return true;
    } catch {
        return false;
    }
}

export function serverHealth(): Promise<unknown> {
    return Fetch.fetchFromServer<unknown>(
        "/health",
        undefined,
        MILLISECONDS_BEFORE_A_HEALTH_READING_TIMES_OUT,
    );
}

export function theServerTookTooLongToAnswer(failure: unknown): boolean {
    return failure instanceof Error && failure.name === "TimeoutError";
}
