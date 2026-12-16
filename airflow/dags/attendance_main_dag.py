"""
attendance_main_dag.py
Main Apache Airflow DAG for the Student Attendance Monitoring System (CSV + Kafka + Airflow, no MySQL).

Schedule: Daily (@daily)
Tasks:
  1. verify_spreadsheet_storage     - Ensures CSV spreadsheets exist and reads current counts
  2. compute_daily_summary          - Aggregates daily totals & percentage into daily_attendance_summary.csv
  3. detect_low_attendance_alerts   - Flags students below 85% attendance into low_attendance_alerts.csv
  4. export_attendance_spreadsheets - Refreshes and verifies all CSV files in Student_Attendance_System/spreadsheets/
"""

import os
import sys
from datetime import datetime, timedelta
from pathlib import Path

from airflow import DAG
try:
    from airflow.providers.standard.operators.python import PythonOperator
except ImportError:
    from airflow.operators.python import PythonOperator

# Make sure Airflow (inside WSL or Linux) can import backend/spreadsheet_sync.py
DAG_FILE = Path(__file__).resolve()
PROJECT_ROOT = DAG_FILE.parents[2]
BACKEND_DIR = PROJECT_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from spreadsheet_sync import (  # noqa: E402
    detect_low_attendance,
    ensure_csv_files,
    export_all_spreadsheets,
    read_attendance_records,
    read_students,
    recompute_daily_summary,
)


def verify_spreadsheet_storage():
    """Task 1: Ensure spreadsheet CSV files exist and log current counts."""
    target_dir = ensure_csv_files()
    students = read_students()
    records = read_attendance_records()
    print(
        f"[Airflow] CSV storage ready at {target_dir}. "
        f"Enrolled students: {len(students)}, Attendance records: {len(records)}"
    )


def compute_daily_summary(**context):
    """Task 2: Compute daily Present/Late/Absent counts and update daily_attendance_summary.csv."""
    summary_date = context.get("ds") or datetime.utcnow().strftime("%Y-%m-%d")
    _, day_row = recompute_daily_summary(target_date=summary_date)
    print(
        f"[Airflow] Summary saved for {summary_date}: "
        f"{day_row['Present']} Present, {day_row['Late']} Late, "
        f"{day_row['Absent']} Absent ({day_row['Attendance Percentage (%)']}%)"
    )


def detect_low_attendance_alerts(**context):
    """Task 3: Flag students whose cumulative attendance is below 85% into low_attendance_alerts.csv."""
    alert_date = context.get("ds") or datetime.utcnow().strftime("%Y-%m-%d")
    threshold = float(os.getenv("LOW_ATTENDANCE_THRESHOLD", "85.0"))
    alerts = detect_low_attendance(alert_date=alert_date, threshold=threshold)
    print(f"[Airflow] Low-attendance alerts processed for {alert_date}: {len(alerts)}")


def export_attendance_spreadsheets():
    """Task 4: Refresh and verify all CSV spreadsheets inside spreadsheets/."""
    result = export_all_spreadsheets()
    print(f"[Airflow] Spreadsheets updated: {result}")


default_args = {
    "owner": "student_attendance_team",
    "depends_on_past": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=2),
}

with DAG(
    dag_id="student_attendance_pipeline",
    default_args=default_args,
    description="Daily Student Attendance aggregation, low-attendance alerts, and CSV spreadsheet sync",
    schedule="@daily",
    start_date=datetime(2026, 12, 1),
    catchup=False,
    tags=["attendance", "kafka", "airflow", "spreadsheets"],
) as dag:
    t1_verify = PythonOperator(
        task_id="verify_spreadsheet_storage",
        python_callable=verify_spreadsheet_storage,
    )

    t2_summary = PythonOperator(
        task_id="compute_daily_summary",
        python_callable=compute_daily_summary,
    )

    t3_alerts = PythonOperator(
        task_id="detect_low_attendance_alerts",
        python_callable=detect_low_attendance_alerts,
    )

    t4_export = PythonOperator(
        task_id="export_attendance_spreadsheets",
        python_callable=export_attendance_spreadsheets,
    )

    t1_verify >> [t2_summary, t3_alerts] >> t4_export
