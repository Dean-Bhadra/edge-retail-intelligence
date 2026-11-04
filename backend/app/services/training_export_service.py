from __future__ import annotations

import json
import sqlite3
from pathlib import Path


def export_stock_training_jsonl(conn: sqlite3.Connection, output_path: str | Path, limit: int | None = None) -> int:
    query = """
        SELECT sm.timestamp, sm.product_id, i.shelf_zone_id AS zone_id,
               sm.new_qty AS current_qty, i.expected_qty, p.reorder_level,
               sm.movement_type, sm.quantity AS movement_quantity
        FROM stock_movements sm
        JOIN products p ON p.product_id = sm.product_id
        LEFT JOIN inventory i ON i.product_id = sm.product_id
        ORDER BY sm.timestamp ASC, sm.movement_id ASC
    """
    params: list[object] = []
    if limit is not None:
        query += " LIMIT ?"
        params.append(limit)
    rows = conn.execute(query, params).fetchall()
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        for row in rows:
            f.write(json.dumps(dict(row), ensure_ascii=False) + "\n")
    return len(rows)


def export_queue_training_jsonl(conn: sqlite3.Connection, output_path: str | Path, limit: int | None = None) -> int:
    query = """
        SELECT timestamp, zone_id, CAST(value AS INTEGER) AS queue_length
        FROM events
        WHERE event_type = 'queue_count'
        ORDER BY timestamp ASC, event_id ASC
    """
    params: list[object] = []
    if limit is not None:
        query += " LIMIT ?"
        params.append(limit)
    rows = conn.execute(query, params).fetchall()
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        for row in rows:
            f.write(json.dumps(dict(row), ensure_ascii=False) + "\n")
    return len(rows)
