"""
spreadsheet_sync.py
Manages student attendance records, daily summaries, and low-attendance alerts
directly in CSV spreadsheet files inside Student_Attendance_System/spreadsheets/
without requiring a MySQL database.
"""

import csv
import os
from collections import defaultdict
from pathlib import Path
from config import Config

STUDENTS_HEADERS = [
    "ID",
    "Student Code",
    "Name",
    "Email",
    "Department",
    "Course",
    "Created At",
]

ATTENDANCE_HEADERS = [
    "Record ID",
    "Student Code",
    "Student Name",
    "Email",
    "Department",
    "Course",
    "Attendance Date",
    "Check-In Time",
    "Status",
    "Remarks",
]

SUMMARY_HEADERS = [
    "Date",
    "Total Students",
    "Present",
    "Late",
    "Absent",
    "Attendance Percentage (%)",
]

ALERTS_HEADERS = [
    "Student ID",
    "Student Code",
    "Student Name",
    "Alert Date",
    "Attendance Percentage (%)",
    "Message",
]


def ensure_spreadsheet_dir():
    """Create the spreadsheets folder if it does not exist yet."""
    target_dir = Path(Config.SPREADSHEET_DIR)
    target_dir.mkdir(parents=True, exist_ok=True)
    return target_dir


def _read_csv_rows(csv_path):
    """Read rows from a UTF-8 CSV file as dictionaries; return [] if missing."""
    if not csv_path.exists():
        return []
    with open(csv_path, mode="r", newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def _write_csv_rows(csv_path, headers, rows):
    """Atomically write dictionary rows to a UTF-8-BOM CSV file."""
    tmp_path = csv_path.with_suffix(".csv.tmp")
    with open(tmp_path, mode="w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=headers, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)
    os.replace(tmp_path, csv_path)


def ensure_csv_files():
    """Ensure the core CSV spreadsheets exist with valid headers."""
    target_dir = ensure_spreadsheet_dir()
    defaults = [
        (target_dir / "students_roster.csv", STUDENTS_HEADERS),
        (target_dir / "student_attendance_records.csv", ATTENDANCE_HEADERS),
        (target_dir / "daily_attendance_summary.csv", SUMMARY_HEADERS),
        (target_dir / "low_attendance_alerts.csv", ALERTS_HEADERS),
    ]
    for path, headers in defaults:
        if not path.exists():
            _write_csv_rows(path, headers, [])
    return target_dir


def read_students():
    """Return all student rows from students_roster.csv."""
    target_dir = ensure_csv_files()
    return _read_csv_rows(target_dir / "students_roster.csv")


def read_attendance_records():
    """Return all attendance rows from student_attendance_records.csv."""
    target_dir = ensure_csv_files()
    return _read_csv_rows(target_dir / "student_attendance_records.csv")


def find_student(student_id=None, student_code=None):
    """Find a student dictionary by ID or Student Code from students_roster.csv."""
    students = read_students()
    target_id = str(student_id).strip() if student_id is not None else None
    target_code = str(student_code).strip() if student_code else None

    for student in students:
        if target_id and str(student.get("ID", "")).strip() == target_id:
            return student
        if target_code and str(student.get("Student Code", "")).strip() == target_code:
            return student
    return None


def upsert_attendance_record(
    student_id=None,
    status="Present",
    attendance_date="",
    check_in_time=None,
    remarks="Kafka stream",
    student_code=None,
):
    """
    Insert or update one attendance record in student_attendance_records.csv
    keyed by (Student Code, Attendance Date). Returns the saved row or None if
    the student is not found in students_roster.csv.
    """
    student = find_student(student_id=student_id, student_code=student_code)
    if student is None:
        return None

    target_dir = ensure_csv_files()
    attendance_csv = target_dir / "student_attendance_records.csv"
    rows = _read_csv_rows(attendance_csv)

    code = student["Student Code"].strip()
    date_str = str(attendance_date).strip()
    time_str = "" if check_in_time is None else str(check_in_time).strip()

    matched_row = None
    max_record_id = 0
    for row in rows:
        try:
            max_record_id = max(max_record_id, int(row.get("Record ID") or 0))
        except ValueError:
            pass
        if (
            row.get("Student Code", "").strip() == code
            and row.get("Attendance Date", "").strip() == date_str
        ):
            matched_row = row

    if matched_row is not None:
        matched_row["Student Name"] = student["Name"]
        matched_row["Email"] = student["Email"]
        matched_row["Department"] = student["Department"]
        matched_row["Course"] = student["Course"]
        matched_row["Check-In Time"] = time_str
        matched_row["Status"] = status
        matched_row["Remarks"] = remarks
        saved_row = matched_row
    else:
        saved_row = {
            "Record ID": str(max_record_id + 1),
            "Student Code": code,
            "Student Name": student["Name"],
            "Email": student["Email"],
            "Department": student["Department"],
            "Course": student["Course"],
            "Attendance Date": date_str,
            "Check-In Time": time_str,
            "Status": status,
            "Remarks": remarks,
        }
        rows.append(saved_row)

    rows.sort(
        key=lambda r: (
            r.get("Attendance Date", ""),
            int(r.get("Record ID") or 0),
        ),
        reverse=True,
    )
    _write_csv_rows(attendance_csv, ATTENDANCE_HEADERS, rows)
    return saved_row


def recompute_daily_summary(target_date=None):
    """
    Aggregate student_attendance_records.csv by date and write daily_attendance_summary.csv.
    Returns (all_summary_rows, target_date_summary_or_None).
    """
    target_dir = ensure_csv_files()
    students = read_students()
    attendance_rows = read_attendance_records()
    total_students = len(students)

    counts_by_date = defaultdict(lambda: {"Present": 0, "Late": 0, "Absent": 0})
    for row in attendance_rows:
        day = row.get("Attendance Date", "").strip()
        status = row.get("Status", "").strip()
        if day and status in ("Present", "Late", "Absent"):
            counts_by_date[day][status] += 1

    summary_rows = []
    for day in sorted(counts_by_date.keys(), reverse=True):
        counts = counts_by_date[day]
        present = counts["Present"]
        late = counts["Late"]
        absent = counts["Absent"]
        pct = round(((present + late) / total_students) * 100, 1) if total_students > 0 else 0.0
        summary_rows.append(
            {
                "Date": day,
                "Total Students": str(total_students),
                "Present": str(present),
                "Late": str(late),
                "Absent": str(absent),
                "Attendance Percentage (%)": str(pct),
            }
        )

    summary_csv = target_dir / "daily_attendance_summary.csv"
    _write_csv_rows(summary_csv, SUMMARY_HEADERS, summary_rows)

    target_row = None
    if target_date:
        for row in summary_rows:
            if row["Date"] == target_date:
                target_row = row
                break
        if target_row is None:
            target_row = {
                "Date": target_date,
                "Total Students": str(total_students),
                "Present": "0",
                "Late": "0",
                "Absent": "0",
                "Attendance Percentage (%)": "0.0",
            }
    return summary_rows, target_row


def detect_low_attendance(alert_date, threshold=85.0):
    """
    Calculate cumulative attendance per student from student_attendance_records.csv
    and upsert alerts below `threshold` into low_attendance_alerts.csv.
    Returns the list of alerts created/updated for `alert_date`.
    """
    target_dir = ensure_csv_files()
    students = read_students()
    attendance_rows = read_attendance_records()

    sessions = defaultdict(lambda: {"total": 0, "attended": 0})
    for row in attendance_rows:
        code = row.get("Student Code", "").strip()
        status = row.get("Status", "").strip()
        if code and status in ("Present", "Late", "Absent"):
            sessions[code]["total"] += 1
            if status in ("Present", "Late"):
                sessions[code]["attended"] += 1

    alerts_csv = target_dir / "low_attendance_alerts.csv"
    existing_alerts = _read_csv_rows(alerts_csv)
    alerts_by_key = {
        (row.get("Student Code", "").strip(), row.get("Alert Date", "").strip()): row
        for row in existing_alerts
    }

    flagged = []
    for student in students:
        code = student.get("Student Code", "").strip()
        stats = sessions.get(code)
        if not stats or stats["total"] == 0:
            continue

        pct = round((stats["attended"] / stats["total"]) * 100, 2)
        if pct < threshold:
            msg = (
                f"{student['Name']} ({code}) attendance is {pct}%, "
                f"below the {threshold}% threshold."
            )
            alert_row = {
                "Student ID": student.get("ID", ""),
                "Student Code": code,
                "Student Name": student.get("Name", ""),
                "Alert Date": alert_date,
                "Attendance Percentage (%)": str(pct),
                "Message": msg,
            }
            alerts_by_key[(code, alert_date)] = alert_row
            flagged.append(alert_row)

    all_alerts = sorted(
        alerts_by_key.values(),
        key=lambda r: (r.get("Alert Date", ""), r.get("Student Code", "")),
        reverse=True,
    )
    _write_csv_rows(alerts_csv, ALERTS_HEADERS, all_alerts)
    return flagged


def export_all_spreadsheets():
    """
    Refresh daily_attendance_summary.csv from the CSV spreadsheets in spreadsheets/
    and return a dictionary with file paths and row counts.
    """
    target_dir = ensure_csv_files()
    students = read_students()
    attendance_rows = read_attendance_records()
    summary_rows, _ = recompute_daily_summary()
    alerts_rows = _read_csv_rows(target_dir / "low_attendance_alerts.csv")

    return {
        "spreadsheet_dir": str(target_dir),
        "files": {
            "students_roster": {
                "path": str(target_dir / "students_roster.csv"),
                "rows": len(students),
            },
            "attendance_records": {
                "path": str(target_dir / "student_attendance_records.csv"),
                "rows": len(attendance_rows),
            },
            "daily_summary": {
                "path": str(target_dir / "daily_attendance_summary.csv"),
                "rows": len(summary_rows),
            },
            "low_attendance_alerts": {
                "path": str(target_dir / "low_attendance_alerts.csv"),
                "rows": len(alerts_rows),
            },
        },
    }


if __name__ == "__main__":
    result = export_all_spreadsheets()
    print("Spreadsheets synced:", result)
