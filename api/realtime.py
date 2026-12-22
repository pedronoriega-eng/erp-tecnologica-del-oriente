"""Bus en memoria para streaming en tiempo real SSE hacia el Dashboard local."""

from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from typing import Any


class RealtimeEventBus:
    def __init__(self) -> None:
        self._subscribers: set[tuple[asyncio.AbstractEventLoop, asyncio.Queue[dict[str, Any]]]] = set()
        self.recent_events: list[dict[str, Any]] = []

    def subscribe(self) -> tuple[asyncio.AbstractEventLoop, asyncio.Queue[dict[str, Any]]]:
        loop = asyncio.get_running_loop()
        q: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=100)
        entry = (loop, q)
        self._subscribers.add(entry)
        return entry

    def unsubscribe(self, entry: tuple[asyncio.AbstractEventLoop, asyncio.Queue[dict[str, Any]]]) -> None:
        self._subscribers.discard(entry)

    @staticmethod
    def _safe_put(q: asyncio.Queue[dict[str, Any]], event: dict[str, Any]) -> None:
        try:
            q.put_nowait(event)
        except asyncio.QueueFull:
            pass

    def publish(self, event_type: str, data: dict[str, Any]) -> None:
        event = {
            "type": event_type,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data": data,
        }
        self.recent_events.append(event)
        if len(self.recent_events) > 50:
            self.recent_events.pop(0)
        for loop, q in list(self._subscribers):
            if not loop.is_closed():
                loop.call_soon_threadsafe(self._safe_put, q, event)


realtime_bus = RealtimeEventBus()


def format_sse(event: dict[str, Any]) -> str:
    return f"event: {event['type']}\ndata: {json.dumps(event, default=str, ensure_ascii=False)}\n\n"
