from fastapi import APIRouter
from app.api.ws import router as websocket_router
from app.api.routes import events, inventory, observations, predictive, products, sales, system, training, zones, alerts, analytics, vision, sensors, mock_pos

api_router = APIRouter()
for router in [system.router, products.router, zones.router, inventory.router, observations.router, sales.router, events.router, predictive.router, training.router, alerts.router, analytics.router, vision.router, sensors.router, mock_pos.router]:
    api_router.include_router(router)
api_router.include_router(websocket_router)

