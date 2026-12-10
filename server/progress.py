from __future__ import annotations

import time
import collections.abc
import contextlib
import contextvars
import dataclasses
import typing

WorkItem = typing.TypeVar("WorkItem")

ITEM_TIME_SMOOTHING = 0.3


@dataclasses.dataclass
class WorkProgress:
    doing: str
    of: int | None = None
    done: int = 0
    began: float | None = None
    ended: float | None = None
    seconds_per_item: float | None = None
    last_item_done: float | None = None
    steps: list[WorkProgress] = dataclasses.field(default_factory=list)

    def finished_an_item(self) -> None:
        now = time.monotonic()
        since = self.last_item_done if self.last_item_done is not None else self.began
        assert since is not None
        took = now - since
        self.seconds_per_item = (
            took
            if self.seconds_per_item is None
            else ITEM_TIME_SMOOTHING * took
            + (1 - ITEM_TIME_SMOOTHING) * self.seconds_per_item
        )
        self.last_item_done = now
        self.done += 1

    def fraction_completed(self) -> float:
        if self.ended is not None:
            return 1.0
        steps = list(self.steps)
        step_in_progress = next((step for step in reversed(steps) if step.ended is None), None)
        fraction_of_step_in_progress = 0.0 if step_in_progress is None else step_in_progress.fraction_completed()
        if not self.of:
            return fraction_of_step_in_progress
        fraction = (self.done + fraction_of_step_in_progress) / self.of
        return min(fraction, 1.0)

    def reported(self) -> dict[str, typing.Any]:
        now = time.monotonic()
        return {
            "doing": self.doing,
            "done": self.done,
            "of": self.of,
            "seconds": 0.0
            if self.began is None
            else round((self.ended if self.ended is not None else now) - self.began, 1),
            "secondsPerItem": None
            if self.seconds_per_item is None
            else round(self.seconds_per_item, 3),
            "state": "waiting"
            if self.began is None
            else "running"
            if self.ended is None
            else "done",
            "steps": [step.reported() for step in list(self.steps)],
        }


_work_being_done: contextvars.ContextVar[WorkProgress | None] = contextvars.ContextVar(
    "work_being_done", default=None
)


@contextlib.contextmanager
def reporting_progress_to(work: WorkProgress) -> typing.Generator[None, None, None]:
    work.began = time.monotonic()
    reporting = _work_being_done.set(work)
    try:
        yield
    finally:
        work.ended = time.monotonic()
        _work_being_done.reset(reporting)


class WorkItemsInProgress(typing.Generic[WorkItem]):
    def __init__(
        self,
        items: collections.abc.Iterable[WorkItem] | collections.abc.AsyncIterable[WorkItem],
        doing: str,
        of: int | None,
    ) -> None:
        self._items = items
        self._doing = doing
        self._of = of

    def __iter__(self) -> collections.abc.Iterator[WorkItem]:
        assert isinstance(self._items, collections.abc.Iterable)
        work, part_of = self._begin()
        try:
            for item in self._items:
                yield item
                work.finished_an_item()
        finally:
            self._end(work, part_of)

    async def __aiter__(self) -> collections.abc.AsyncIterator[WorkItem]:
        assert isinstance(self._items, collections.abc.AsyncIterable)
        work, part_of = self._begin()
        try:
            async for item in self._items:
                yield item
                work.finished_an_item()
        finally:
            self._end(work, part_of)

    def _begin(self) -> tuple[WorkProgress, WorkProgress | None]:
        work = WorkProgress(self._doing, self._of, began=time.monotonic())
        part_of = _work_being_done.get()
        if part_of is not None:
            part_of.steps.append(work)
        _work_being_done.set(work)
        return work, part_of

    def _end(self, work: WorkProgress, part_of: WorkProgress | None) -> None:
        work.ended = time.monotonic()
        _work_being_done.set(part_of)


def with_progress(
    items: collections.abc.Iterable[WorkItem] | collections.abc.AsyncIterable[WorkItem],
    doing: str,
    of: int | None = None,
) -> WorkItemsInProgress[WorkItem]:
    return WorkItemsInProgress(
        items, doing, len(items) if of is None and isinstance(items, collections.abc.Sized) else of
    )
