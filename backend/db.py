"""
db.py
Handles MySQL database connections and ensures the database and tables exist.
"""

import re
import mysql.connector
from mysql.connector import Error
from config import Config


def _validate_db_name(db_name):
    """Ensure the database name contains only safe identifier characters."""
    if not re.fullmatch(r"[A-Za-z0-9_]+", db_name):
        raise ValueError(
            "DB_NAME may only contain letters, numbers, and underscores."
        )


def get_db_connection(include_database=True):
    """
    Create and return a new MySQL database connection using settings from Config.
    Set include_database=False when connecting before the database is created.
    """
    Config.validate()

    params = {
        "host": Config.DB_HOST,
        "port": Config.DB_PORT,
        "user": Config.DB_USER,
        "password": Config.DB_PASSWORD,
    }
    if include_database:
        params["database"] = Config.DB_NAME

    return mysql.connector.connect(**params)


def init_db():
    """
    Create the target database (if missing) and all required tables:
    students, attendance, daily_attendance_summary, and low_attendance_alerts.
    """
    _validate_db_name(Config.DB_NAME)

    connection = None
    cursor = None

    try:
        connection = get_db_connection(include_database=False)
        cursor = connection.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{Config.DB_NAME}`")
        cursor.execute(f"USE `{Config.DB_NAME}`")

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS students (
                id INT AUTO_INCREMENT PRIMARY KEY,
                student_code VARCHAR(50) NOT NULL UNIQUE,
                name VARCHAR(120) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                department VARCHAR(100) NOT NULL,
                course VARCHAR(150) NOT NULL DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS attendance (
                id INT AUTO_INCREMENT PRIMARY KEY,
                student_id INT NOT NULL,
                attendance_date DATE NOT NULL,
                check_in_time TIME NULL,
                status ENUM('Present', 'Absent', 'Late') NOT NULL,
                remarks VARCHAR(255) NOT NULL DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_attendance_student
                    FOREIGN KEY (student_id) REFERENCES students(id)
                    ON DELETE CASCADE,
                CONSTRAINT uq_student_attendance_date
                    UNIQUE (student_id, attendance_date)
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS daily_attendance_summary (
                id INT AUTO_INCREMENT PRIMARY KEY,
                summary_date DATE NOT NULL UNIQUE,
                total_students INT NOT NULL DEFAULT 0,
                present_count INT NOT NULL DEFAULT 0,
                late_count INT NOT NULL DEFAULT 0,
                absent_count INT NOT NULL DEFAULT 0,
                attendance_percentage DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS low_attendance_alerts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                student_id INT NOT NULL,
                alert_date DATE NOT NULL,
                attendance_percentage DECIMAL(5, 2) NOT NULL,
                message VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_alert_student
                    FOREIGN KEY (student_id) REFERENCES students(id)
                    ON DELETE CASCADE,
                CONSTRAINT uq_student_alert_date
                    UNIQUE (student_id, alert_date)
            )
            """
        )

        connection.commit()
    except Error as err:
        raise RuntimeError(f"Failed to initialize MySQL database/tables: {err}") from err
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None and connection.is_connected():
            connection.close()
