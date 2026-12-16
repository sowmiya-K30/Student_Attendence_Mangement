"""
kafka_consumer.py
Main Apache Kafka consumer worker for the Student Attendance Monitoring System.
Listens to the 'student_attendance_events' topic and writes each event directly
into the CSV spreadsheets inside spreadsheets/ (no MySQL required).
"""

import json
from datetime import date, datetime
from kafka import KafkaConsumer

from config import Config
from spreadsheet_sync import (
    ensure_csv_files,
    export_all_spreadsheets,
    upsert_attendance_record,
)

VALID_STATUSES = {"Present", "Absent", "Late"}


def process_event(event):
    """Validate one Kafka attendance event, upsert it into CSV spreadsheets, and refresh summaries."""
    student_id = event.get("student_id")
    student_code = event.get("student_code")
    status = str(event.get("status", "")).strip()
    attendance_date = str(event.get("attendance_date") or date.today().isoformat()).strip()
    check_in_time = event.get("check_in_time")
    remarks = str(event.get("remarks", "Kafka stream")).strip()

    if (student_id is None and not student_code) or status not in VALID_STATUSES:
        print(f"[Kafka Consumer] Skipping invalid event: {event}")
        return False

    if status == "Absent":
        check_in_time = None
    elif not check_in_time:
        check_in_time = datetime.now().strftime("%H:%M:%S")

    saved_row = upsert_attendance_record(
        student_id=student_id,
        student_code=student_code,
        status=status,
        attendance_date=attendance_date,
        check_in_time=check_in_time,
        remarks=remarks,
    )
    if saved_row is None:
        print(
            f"[Kafka Consumer] Student (id={student_id}, code={student_code}) "
            "not found in students_roster.csv; skipping."
        )
        return False

    export_all_spreadsheets()
    print(
        f"[Kafka Consumer] Saved {saved_row['Student Code']} ({status} on {attendance_date}) "
        "& updated spreadsheets."
    )
    return True


def run_consumer():
    """Start the continuous Kafka consumer loop."""
    ensure_csv_files()
    print(
        f"[Kafka Consumer] Listening on topic '{Config.KAFKA_TOPIC}' "
        f"at {Config.KAFKA_BOOTSTRAP_SERVERS}..."
    )

    consumer = KafkaConsumer(
        Config.KAFKA_TOPIC,
        bootstrap_servers=Config.KAFKA_BOOTSTRAP_SERVERS.split(","),
        group_id=Config.KAFKA_GROUP_ID,
        auto_offset_reset="latest",
        enable_auto_commit=True,
        value_deserializer=lambda raw: json.loads(raw.decode("utf-8")),
    )

    try:
        for message in consumer:
            process_event(message.value)
    except KeyboardInterrupt:
        print("\n[Kafka Consumer] Stopping gracefully...")
    finally:
        consumer.close()


if __name__ == "__main__":
    run_consumer()
