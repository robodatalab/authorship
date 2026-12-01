from __future__ import annotations

import abc

from server.publishing import tools


class EpubItem(abc.ABC):
    @abc.abstractmethod
    def export(self, epub_writer: tools.EpubWriter) -> None: ...
