const WAIT_BETWEEN_ATTEMPTS_IN_MILLISECONDS = 20;
const ATTEMPTS = 100;

export class PanelActionExecutor {
    private nextAttempt: number | null = null;

    execute<Target>(
        findTarget: () => Target | null,
        action: (target: Target) => void,
    ): void {
        if (this.nextAttempt !== null) {
            window.clearTimeout(this.nextAttempt);
        }
        this.attempt(findTarget, action, ATTEMPTS);
    }

    private attempt<Target>(
        findTarget: () => Target | null,
        action: (target: Target) => void,
        attemptsLeft: number,
    ): void {
        if (attemptsLeft === 0) {
            return;
        }
        this.nextAttempt = window.setTimeout(() => {
            const target = findTarget();
            if (target === null) {
                this.attempt(findTarget, action, attemptsLeft - 1);
                return;
            }
            action(target);
        }, WAIT_BETWEEN_ATTEMPTS_IN_MILLISECONDS);
    }
}
