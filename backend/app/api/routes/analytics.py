from fastapi import APIRouter, Query
from typing import Literal
from datetime import datetime, timedelta
import sqlite3
from app.core.database import db_session

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

def get_time_format(interval: str) -> str:
    if interval == "hour":
        return "%Y-%m-%d %H:00:00"
    elif interval == "day":
        return "%Y-%m-%d"
    return "%Y-%m-%d %H:%M:00"

@router.get("/footfall")
def get_footfall(
    start: str = Query(None, description="ISO format start date"),
    end: str = Query(None, description="ISO format end date"),
    interval: Literal["hour", "day", "minute"] = "hour"
):
    if not start:
        start = (datetime.utcnow() - timedelta(days=7)).isoformat()
    if not end:
        end = datetime.utcnow().isoformat()
        
    time_fmt = get_time_format(interval)
    
    with db_session() as conn:
        cursor = conn.execute(f"""
            SELECT strftime('{time_fmt}', timestamp) as bucket, 
                   SUM(CASE WHEN event_type = 'entry' THEN 1 ELSE 0 END) as entries,
                   SUM(CASE WHEN event_type = 'exit' THEN 1 ELSE 0 END) as exits
            FROM events
            WHERE event_type IN ('entry', 'exit')
            AND timestamp >= ? AND timestamp <= ?
            GROUP BY bucket
            ORDER BY bucket ASC
        """, (start, end))
        results = [dict(row) for row in cursor.fetchall()]
        return {"data": results}

@router.get("/occupancy")
def get_occupancy(
    start: str = Query(None),
    end: str = Query(None),
    interval: Literal["hour", "day", "minute"] = "hour"
):
    if not start:
        start = (datetime.utcnow() - timedelta(days=7)).isoformat()
    if not end:
        end = datetime.utcnow().isoformat()
        
    time_fmt = get_time_format(interval)
    
    with db_session() as conn:
        cursor = conn.execute(f"""
            SELECT strftime('{time_fmt}', timestamp) as bucket, 
                   MAX(occupancy) as max_occupancy,
                   AVG(occupancy) as avg_occupancy
            FROM occupancy_snapshots
            WHERE timestamp >= ? AND timestamp <= ?
            GROUP BY bucket
            ORDER BY bucket ASC
        """, (start, end))
        results = [dict(row) for row in cursor.fetchall()]
        return {"data": results}

@router.get("/heatmap")
def get_heatmap(
    start: str = Query(None),
    end: str = Query(None)
):
    if not start:
        start = (datetime.utcnow() - timedelta(days=1)).isoformat()
    if not end:
        end = datetime.utcnow().isoformat()
        
    # Coarse grid: round to 2 decimal places (approx 100x100 grid)
    with db_session() as conn:
        cursor = conn.execute("""
            SELECT ROUND(x, 2) as grid_x, ROUND(y, 2) as grid_y, COUNT(*) as intensity
            FROM movement_positions
            WHERE timestamp >= ? AND timestamp <= ?
            GROUP BY grid_x, grid_y
        """, (start, end))
        results = [dict(row) for row in cursor.fetchall()]
        return {"data": results}

@router.get("/sales")
def get_sales(
    start: str = Query(None),
    end: str = Query(None),
    interval: Literal["hour", "day"] = "day"
):
    if not start:
        start = (datetime.utcnow() - timedelta(days=30)).isoformat()
    if not end:
        end = datetime.utcnow().isoformat()
        
    time_fmt = get_time_format(interval)
    
    with db_session() as conn:
        # Timeseries
        ts_cursor = conn.execute(f"""
            SELECT strftime('{time_fmt}', s.timestamp) as bucket,
                   SUM(s.quantity * p.price) as revenue,
                   SUM(s.quantity) as items_sold,
                   COUNT(s.sale_event_id) as transaction_count
            FROM sales_events s
            JOIN products p ON s.product_id = p.product_id
            WHERE s.timestamp >= ? AND s.timestamp <= ?
            GROUP BY bucket
            ORDER BY bucket ASC
        """, (start, end))
        timeseries = [dict(row) for row in ts_cursor.fetchall()]
        
        # Totals
        totals_cursor = conn.execute("""
            SELECT SUM(s.quantity * p.price) as total_revenue,
                   SUM(s.quantity) as total_items_sold,
                   COUNT(s.sale_event_id) as total_transactions
            FROM sales_events s
            JOIN products p ON s.product_id = p.product_id
            WHERE s.timestamp >= ? AND s.timestamp <= ?
        """, (start, end))
        totals = dict(totals_cursor.fetchone() or {"total_revenue": 0, "total_items_sold": 0, "total_transactions": 0})
        
        # Top products
        top_cursor = conn.execute("""
            SELECT p.product_name, SUM(s.quantity) as items_sold, SUM(s.quantity * p.price) as revenue
            FROM sales_events s
            JOIN products p ON s.product_id = p.product_id
            WHERE s.timestamp >= ? AND s.timestamp <= ?
            GROUP BY p.product_id
            ORDER BY revenue DESC
            LIMIT 5
        """, (start, end))
        top_products = [dict(row) for row in top_cursor.fetchall()]
        
        return {
            "timeseries": timeseries,
            "totals": totals,
            "top_products": top_products
        }

@router.get("/zones")
def get_zone_analytics(
    start: str = Query(None),
    end: str = Query(None)
):
    if not start:
        start = (datetime.utcnow() - timedelta(days=1)).isoformat()
    if not end:
        end = datetime.utcnow().isoformat()
        
    with db_session() as conn:
        cursor = conn.execute("""
            SELECT z.zone_name, z.zone_type,
                   COUNT(e.event_id) as event_count,
                   AVG(CASE WHEN e.event_type = 'dwell' THEN CAST(json_extract(e.metadata, '$.dwell_time') AS FLOAT) ELSE NULL END) as avg_dwell_time,
                   AVG(CASE WHEN e.event_type = 'queue_count' THEN CAST(json_extract(e.metadata, '$.estimated_wait_time') AS FLOAT) ELSE NULL END) as avg_wait_time
            FROM zones z
            LEFT JOIN events e ON z.zone_id = e.zone_id AND e.timestamp >= ? AND e.timestamp <= ?
            GROUP BY z.zone_id
        """, (start, end))
        results = [dict(row) for row in cursor.fetchall()]
        return {"data": results}
