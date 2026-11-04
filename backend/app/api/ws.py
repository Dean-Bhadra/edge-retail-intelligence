from __future__ import annotations

import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services.runtime_state import runtime_state
from app.ws.manager import ConnectionManager

router = APIRouter(tags=["Realtime"])
manager = ConnectionManager()


@router.websocket("/ws/live")
async def live_websocket(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.send_json({
                "type": "live_state",
                "data": runtime_state.latest,
                "pipeline_running": runtime_state.pipeline_running,
            })
            await asyncio.sleep(5)
    except WebSocketDisconnect:
        await manager.disconnect(websocket)
    except Exception:
        await manager.disconnect(websocket)
