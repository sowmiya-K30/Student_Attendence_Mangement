"""
kafka_producer.py
Publishes real-time student attendance check-in events to an Apache Kafka topic.
Can be imported by Flask (app.py) or run directly to simulate live check-ins.
"""

import json
from datetime import date, datetime
from kafka import KafkaProducer
from kafka.errors import KafkaError

from config import Config


def create_producer():
    """Create a KafkaProducer configured for JSON messages."""
    return KafkaProducer(
        bootstrap_servers=Config.KAFKA_BOOTSTRAP_SERVERS.split(","),
        value_serializer=lambda payload: json.dumps(payload).encode("utf-8"),
        request_timeout_ms=5000,
    )


def send_attendance_event(
    student_id,
    status,
    attendance_date=None,
    check_in_time=None,
    remarks="Streamed via Kafka",
):
    """
    Publish one attendance event to the Kafka topic.
    Returns metadata about the sent Kafka message.
    """
    event_date = attendance_date or date.today().isoformat()
    if status == "Absent":
        event_time = None
    else:
        event_time = check_in_time or datetime.now().strftime("%H:%M:%S")

    event = {
        "student_id": int(student_id),
        "status": status,
        "attendance_date": event_date,
        "check_in_time": event_time,
        "remarks": remarks,
        "emitted_at": datetime.utcnow().isoformat() + "Z",
    }

    producer = None
    try:
        producer = create_producer()
        future = producer.send(Config.KAFKA_TOPIC, value=event)
        record_metadata = future.get(timeout=5)
        producer.flush()
        return {
            "topic": record_metadata.topic,
            "partition": record_metadata.partition,
            "offset": record_metadata.offset,
            "event": event,
        }
    except KafkaError as err:
        raise RuntimeError(f"Kafka publish failed: {err}") from err
    finally:
        if producer is not None:
            producer.close()


if __name__ == "__main__":
    # Quick manual test: sends one sample check-in event for student_id=1
    print(f"Sending sample event to topic '{Config.KAFKA_TOPIC}'...")
    result = send_attendance_event(student_id=1, status="Present")
    print("Sent:", result)
