import type * as vscode from "vscode";

import type * as Storydoc from "authordoc/storydoc";
import type * as AuthorFileSession from "../author_file_session";
import * as Jobs from "../async_jobs/jobs";
import * as Fetch from "../server/fetch";
import * as StoryGeneration from "./story_generation";

const STATUS = "/generate/story/status";

export class StoryGenerationWorkflow implements AuthorFileSession.ContentManager {
    private suggestionsSubscription: vscode.Disposable | null = null;

    onAttached(session: AuthorFileSession.AuthorFileSession): void {
        const listener = new ResolvedSuggestionsListener();
        this.suggestionsSubscription = session.subscribeToDiffs(listener);
    }

    onDetached(): void {
        this.suggestionsSubscription?.dispose();
    }

    async step(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const stage = StoryGeneration.getNextStage(session.document);
        if (stage === null) {
            return;
        }
        const path = session.uri.fsPath;
        const story = session.document.serialize();
        await Jobs.startServerJob("/generate/story", { path, story, stage });
        await this.receiveStage(session);
    }

    async resume(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const jobId = encodeURIComponent(session.uri.fsPath);
        try {
            await Fetch.fetchFromServer(`${STATUS}?id=${jobId}`);
            await this.receiveStage(session);
        } catch {}
    }

    async quit(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        session.modifyDocument(StoryGeneration.removeStoryGeneration);
        const path = session.uri.fsPath;
        try {
            await Fetch.fetchFromServer("/jobs/cancel", { path });
        } catch {}
    }

    private async receiveStage(session: AuthorFileSession.AuthorFileSession): Promise<void> {
        const { stage, story } =
            await Jobs.awaitServerJob<StoryGeneration.StoryGenerationStageJob>(
                STATUS,
                session.uri.fsPath,
                null,
            );
        const nextStage = StoryGeneration.getNextStage(session.document);
        if (story !== null && stage === nextStage) {
            session.modifyDocument((document) =>
                StoryGeneration.addSuggestions(document, story),
            );
        }
    }
}

class ResolvedSuggestionsListener implements AuthorFileSession.DiffListener {
    onAttached(): void {}

    onDiff(
        session: AuthorFileSession.AuthorFileSession,
        documentBefore: Storydoc.Document,
    ): void {
        const resolvedCells = StoryGeneration.getResolvedSuggestions(
            documentBefore,
            session.document,
        );
        if (resolvedCells.length === 0) {
            return;
        }
        queueMicrotask(() => {
            session.modifyDocument((document) =>
                StoryGeneration.recordResolvedSuggestions(
                    document,
                    resolvedCells,
                ),
            );
        });
    }

    onDetached(): void {}
}
