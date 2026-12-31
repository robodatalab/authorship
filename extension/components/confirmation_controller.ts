export class Confirmation {
    readonly answer = Promise.withResolvers<boolean>();

    constructor(
        readonly question: string,
        readonly confirmLabel: string,
    ) {}
}

export interface ConfirmationListener {
    showConfirmation(confirmation: Confirmation | null): void;
}

export class ConfirmationController {
    private static readonly instance = new ConfirmationController();
    private readonly confirmations: Confirmation[] = [];
    private readonly listeners = new Set<ConfirmationListener>();

    static getInstance(): ConfirmationController {
        return ConfirmationController.instance;
    }

    ask(question: string, confirmLabel: string): Promise<boolean> {
        const confirmation = new Confirmation(question, confirmLabel);
        this.confirmations.push(confirmation);
        this.notifyListeners();
        return confirmation.answer.promise;
    }

    confirm(): void {
        this.giveAnswer(true);
    }

    decline(): void {
        this.giveAnswer(false);
    }

    addListener(listener: ConfirmationListener): void {
        this.listeners.add(listener);
        this.notifyListeners();
    }

    removeListener(listener: ConfirmationListener): void {
        this.listeners.delete(listener);
    }

    private giveAnswer(isConfirmed: boolean): void {
        const confirmation = this.confirmations.shift()!;
        this.notifyListeners();
        confirmation.answer.resolve(isConfirmed);
    }

    private notifyListeners(): void {
        const confirmation = this.confirmations[0] ?? null;
        for (const listener of this.listeners) {
            listener.showConfirmation(confirmation);
        }
    }
}
