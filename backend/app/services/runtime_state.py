from __future__ import annotations
from dataclasses import dataclass, field
import time
from typing import Any

@dataclass
class RuntimeState:
    started_at: float = field(default_factory=time.time)
    latest: dict[str, Any] = field(default_factory=dict)
    pipeline_running: bool = False
    pipeline_error: str | None = None

runtime_state = RuntimeState()
