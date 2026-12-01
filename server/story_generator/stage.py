from __future__ import annotations

import abc

from authordoc import storydoc


class StageStep(abc.ABC):

    @abc.abstractmethod
    async def __call__(self, document: storydoc.Document) -> storydoc.Document:
        pass


class Stage(abc.ABC):

    @abc.abstractmethod
    def run(self, document: storydoc.Document) -> list[StageStep]:
        pass
