const MILLISECONDS_BEFORE_A_PROBE_TIMES_OUT = 1_000;

const MILLISECONDS_BEFORE_A_HEALTH_READING_TIMES_OUT = 10_000;

export class ServerConnection {
    constructor(private readonly getPort: () => number) {}

    get port(): number {
        const port = this.getPort();
        return port;
    }

    async fetch<Answer>(
        route: string,
        requestBody?: unknown,
        millisecondsBeforeGivingUp?: number,
    ): Promise<Answer> {
        const response = await fetch(`http://127.0.0.1:${this.port}${route}`, {
            method: requestBody === undefined ? "GET" : "POST",
            headers:
                requestBody === undefined
                    ? undefined
                    : { "content-type": "application/json" },
            body:
                requestBody === undefined
                    ? undefined
                    : JSON.stringify(requestBody),
            signal:
                millisecondsBeforeGivingUp === undefined
                    ? undefined
                    : AbortSignal.timeout(millisecondsBeforeGivingUp),
        });
        if (!response.ok) {
            const refusal = await whyTheServerRefused(route, response);
            throw new Error(refusal);
        }
        const answer = (await response.json()) as Answer;
        return answer;
    }

    async isAnswering(): Promise<boolean> {
        try {
            await this.fetch<unknown>(
                "/health",
                undefined,
                MILLISECONDS_BEFORE_A_PROBE_TIMES_OUT,
            );
            return true;
        } catch {
            return false;
        }
    }

    async getHealth(): Promise<unknown> {
        const health = await this.fetch<unknown>(
            "/health",
            undefined,
            MILLISECONDS_BEFORE_A_HEALTH_READING_TIMES_OUT,
        );
        return health;
    }
}

export function theServerTookTooLongToAnswer(failure: unknown): boolean {
    return failure instanceof Error && failure.name === "TimeoutError";
}

async function whyTheServerRefused(
    route: string,
    response: Response,
): Promise<string> {
    const refusal = (await response.json().catch(() => ({}))) as {
        detail?: string;
    };
    return refusal.detail ?? `${route} answered ${response.status}`;
}
