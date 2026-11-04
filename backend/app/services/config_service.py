from app.core.config import settings
from app.core.database import db_session

def load_thresholds_from_db():
    """
    Loads all configurable thresholds from the database into the runtime settings.
    """
    # Mapping of DB threshold_type to settings attribute names
    mapping = {
        'confidence_threshold': 'confidence_threshold',
        'occupancy_log_interval_seconds': 'occupancy_log_interval_seconds',
        'queue_arrival_window': 'queue_arrival_window',
        'queue_service_window': 'queue_service_window',
        'theft_window': 'theft_review_window_seconds'
    }

    try:
        with db_session() as conn:
            cursor = conn.execute("SELECT threshold_type, threshold_value FROM thresholds WHERE is_active = 1")
            for row in cursor.fetchall():
                t_type = row["threshold_type"]
                t_val = row["threshold_value"]
                
                # Check mapping
                if t_type in mapping:
                    attr_name = mapping[t_type]
                    # Since settings is a dataclass without frozen=True now, we can update it
                    if hasattr(settings, attr_name):
                        # Ensure correct type based on defaults
                        current_type = type(getattr(settings, attr_name))
                        setattr(settings, attr_name, current_type(t_val))
    except Exception as e:
        import logging
        logging.error(f"Failed to load thresholds from DB: {e}")

def update_thresholds_in_db(updates: dict):
    """
    Updates the database with new config values and syncs them to runtime.
    """
    mapping = {
        'confidence_threshold': 'confidence_threshold',
        'occupancy_log_interval_seconds': 'occupancy_log_interval_seconds',
        'queue_arrival_window': 'queue_arrival_window',
        'queue_service_window': 'queue_service_window',
        'theft_review_window_seconds': 'theft_window'
    }

    with db_session() as conn:
        for attr_name, t_val in updates.items():
            if attr_name in mapping:
                t_type = mapping[attr_name]
                
                # Upsert query
                conn.execute("""
                    INSERT INTO thresholds (threshold_name, threshold_type, threshold_value, unit)
                    VALUES (?, ?, ?, 'unknown')
                    ON CONFLICT(threshold_type) DO UPDATE SET 
                        threshold_value=excluded.threshold_value,
                        updated_at=CURRENT_TIMESTAMP
                """, (attr_name.replace("_", " ").title(), t_type, t_val))
                
                # Update runtime
                if hasattr(settings, attr_name):
                    current_type = type(getattr(settings, attr_name))
                    setattr(settings, attr_name, current_type(t_val))
