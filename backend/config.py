"""
config.py
Reads database, Flask, Kafka, and spreadsheet settings from environment variables.
If a .env file exists in the backend folder, python-dotenv loads it automatically.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent

# Load variables from backend/.env into the environment (if the file exists)
load_dotenv(BASE_DIR / ".env")


class Config:
    """Central configuration class for the Flask backend and Kafka workers."""

    # MySQL connection settings (read from environment variables)
    DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
    DB_PORT = int(os.getenv("DB_PORT", "3306"))
    DB_USER = os.getenv("DB_USER")
    DB_PASSWORD = os.getenv("DB_PASSWORD")
    DB_NAME = os.getenv("DB_NAME", "student_attendance")

    # Flask server settings
    FLASK_DEBUG = os.getenv("FLASK_DEBUG", "False").lower() == "true"
    PORT = int(os.getenv("PORT", "5000"))

    # Apache Kafka settings
    KAFKA_BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "127.0.0.1:9092")
    KAFKA_TOPIC = os.getenv("KAFKA_TOPIC", "student_attendance_events")
    KAFKA_GROUP_ID = os.getenv("KAFKA_GROUP_ID", "attendance_mysql_consumer")

    # Spreadsheet output folder attached to the project root
    SPREADSHEET_DIR = Path(
        os.getenv("SPREADSHEET_DIR", str(PROJECT_ROOT / "spreadsheets"))
    )

    @classmethod
    def validate(cls):
        """Ensure required database credentials are present before connecting."""
        missing = []
        if not cls.DB_USER:
            missing.append("DB_USER")
        if cls.DB_PASSWORD is None:
            missing.append("DB_PASSWORD")
        if not cls.DB_NAME:
            missing.append("DB_NAME")

        if missing:
            raise ValueError(
                f"Missing required environment variable(s): {', '.join(missing)}. "
                "Check backend/.env based on backend/.env.example."
            )
