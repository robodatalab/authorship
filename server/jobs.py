import abc
import asyncio
import functools
import multiprocessing
import os
import threading
import dataclasses
import multiprocessing.connection
import multiprocessing.process
import typing
import uuid

import fastapi

from server import log, progress

_log = log.logger(__name__)

_SECONDS_BETWEEN_SNAPSHOTS = 0.2

_PROCESSES = multiprocessing.get_context("spawn")


class Job(abc.ABC):
    """A cancellable unit of work of a named kind, keyed by the file it produces."""

    kind: str

    def __init__(self, target: str) -> None:
        self.id = uuid.uuid4().hex
        self.target = target
        self.progress = progress.WorkProgress(self.kind)

    @abc.abstractmethod
    async def execute(self) -> None:
        pass

    @abc.abstractmethod
    def snapshot(self) -> dict[str, typing.Any]:
        pass

    def status(self) -> dict[str, typing.Any]:
        snapshot = self.snapshot()
        fraction_completed = self.progress.fraction_completed()
        return {"progress": fraction_completed, **snapshot}


@dataclasses.dataclass(frozen=True)
class _JobSnapshotSent:
    snapshot: dict[str, typing.Any]


@dataclasses.dataclass(frozen=True)
class _JobFailed:
    error: str


@dataclasses.dataclass
class _JobInItsProcess:
    job: Job
    process: multiprocessing.process.BaseProcess
    snapshot: dict[str, typing.Any]
    begun: bool = False
    done: bool = False
    stopped: bool = False
    error: str | None = None

    @property
    def status(self) -> str:
        """Waiting for a worker, holding one, or finished with."""
        if self.done:
            return "done"
        return "running" if self.begun else "pending"


async def _execute(job: Job) -> None:
    with progress.reporting_progress_to(job.progress):
        await job.execute()


def _exit_once_the_server_is_gone(lifeline: multiprocessing.connection.Connection) -> None:
    try:
        lifeline.recv()
    except EOFError:
        pass
    os._exit(1)


def _send_snapshots_until_finished(job: Job, reporting: multiprocessing.connection.Connection, finished: threading.Event) -> None:
    while True:
        status = job.status()
        snapshot_sent = _JobSnapshotSent(status)
        reporting.send(snapshot_sent)
        if finished.wait(_SECONDS_BETWEEN_SNAPSHOTS):
            return


def _run_in_its_process(job: Job, reporting: multiprocessing.connection.Connection, lifeline: multiprocessing.connection.Connection) -> None:
    log.setup()
    watching_the_server = threading.Thread(target=_exit_once_the_server_is_gone, args=(lifeline,), daemon=True)
    watching_the_server.start()
    finished = threading.Event()
    sending = threading.Thread(target=_send_snapshots_until_finished, args=(job, reporting, finished), daemon=True)
    sending.start()
    failure: str | None = None
    try:
        asyncio.run(_execute(job))
    except Exception as err:
        failure = str(err)
        _log.exception("%s failed for %s", job.kind, job.target)
    finished.set()
    sending.join()
    last_status = job.status()
    last_snapshot_sent = _JobSnapshotSent(last_status)
    reporting.send(last_snapshot_sent)
    if failure is not None:
        job_failed = _JobFailed(failure)
        reporting.send(job_failed)
    reporting.close()


class ParallelJobsManager:
    """The job in flight, or the last one finished, per target file. Starting a
    job for a target that already has one supersedes it — the newer write wins.
    A finished job lingers so its result can be polled, until it is replaced.

    Every job runs in a process of its own, so that a job outlives the request
    that started it, stopping or superseding it kills it at once, and it ends
    with the server."""

    def __init__(self) -> None:
        self._by_target: dict[str, _JobInItsProcess] = {}

    def start(self, job: Job) -> Job:
        superseded = self._by_target.get(job.target)
        if superseded is not None and not superseded.done:
            self._kill(superseded)
        reporting_received, reporting_sent = _PROCESSES.Pipe(duplex=False)
        lifeline_watched, lifeline_held = _PROCESSES.Pipe(duplex=False)
        process = _PROCESSES.Process(
            target=_run_in_its_process,
            args=(job, reporting_sent, lifeline_watched),
            daemon=True,
        )
        process.start()
        reporting_sent.close()
        lifeline_watched.close()
        first_status = job.status()
        running = _JobInItsProcess(job, process, first_status)
        self._by_target[job.target] = running
        following = threading.Thread(target=self._follow, args=(running, reporting_received, lifeline_held), daemon=True)
        following.start()
        _log.info("%s started for %s", job.kind, job.target)
        return job

    def get(self, job_id: str) -> Job | None:
        by_id = self._by_id()
        running = by_id.get(job_id)
        return None if running is None else running.job

    def cancel(self, job_id: str) -> None:
        by_id = self._by_id()
        running = by_id[job_id]
        if running.done:
            del self._by_target[running.job.target]
            return
        self._kill(running)

    def reported(self, job_id: str) -> dict[str, typing.Any]:
        by_id = self._by_id()
        running = by_id[job_id]
        return {"running": not running.done, "error": running.error, **running.snapshot}

    def in_flight(self) -> list[dict[str, typing.Any]]:
        """Every job still waiting for a worker or running on one."""
        return [
            {
                "id": running.job.id,
                "kind": running.job.kind,
                "path": running.job.target,
                "status": running.status,
            }
            for running in self._by_target.values()
            if not running.done
        ]

    def _by_id(self) -> dict[str, _JobInItsProcess]:
        return {running.job.id: running for running in self._by_target.values()}

    def _kill(self, running: _JobInItsProcess) -> None:
        running.stopped = True
        running.process.kill()

    def _follow(self, running: _JobInItsProcess, reporting: multiprocessing.connection.Connection, lifeline: multiprocessing.connection.Connection) -> None:
        while True:
            try:
                message = reporting.recv()
            except EOFError:
                break
            if isinstance(message, _JobSnapshotSent):
                running.snapshot = message.snapshot
                running.begun = True
            elif isinstance(message, _JobFailed):
                running.error = message.error
        running.process.join()
        reporting.close()
        lifeline.close()
        exit_code = running.process.exitcode
        if exit_code != 0 and running.error is None and not running.stopped:
            running.error = f"The {running.job.kind} ended with exit code {exit_code}"
        running.done = True
        _log.info(
            "%s %s for %s",
            running.job.kind,
            "stopped" if running.stopped else "finished",
            running.job.target,
        )



def job_endpoint(app: fastapi.FastAPI, post: str, get: str) -> typing.Callable[[typing.Callable[..., Job]], typing.Callable[..., Job]]:
    def register_job_endpoints(create_job: typing.Callable[..., Job]) -> typing.Callable[..., Job]:
        type_hints = typing.get_type_hints(create_job)
        job_type = type_hints["return"]

        @functools.wraps(create_job)
        def start_job(*args: typing.Any, **kwargs: typing.Any) -> dict[str, typing.Any]:
            job = create_job(*args, **kwargs)
            app.state.jobs.start(job)
            return {"id": job.id}

        def job_status(id: str) -> dict[str, typing.Any]:
            job = app.state.jobs.get(id)
            if not isinstance(job, job_type):
                raise fastapi.HTTPException(status_code=404, detail=f"No {job_type.kind} job for {id}")
            status = app.state.jobs.reported(id)
            return status

        register_start_job = app.post(post, status_code=202, response_model=None)
        register_start_job(start_job)
        register_job_status = app.get(get)
        register_job_status(job_status)
        return create_job

    return register_job_endpoints
