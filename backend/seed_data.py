"""
seed_data.py
Inserts starter sample students and weekly attendance records into MySQL
(only if not already present) and generates the initial spreadsheets.
"""

from datetime import date, timedelta
from db import get_db_connection, init_db
from spreadsheet_sync import export_all_spreadsheets

SAMPLE_STUDENTS = [
    ("STU-2026-101", "Aarav Sharma", "aarav.sharma@edupulse.edu", "Computer Science", "CS-301 Distributed Systems"),
    ("STU-2026-104", "Priya Nair", "priya.nair@edupulse.edu", "Data Science & AI", "DS-210 Machine Learning"),
    ("STU-2026-112", "Liam Carter", "liam.carter@edupulse.edu", "Electrical Engineering", "EE-204 Digital Signal Proc."),
    ("STU-2026-119", "Sofia Rodriguez", "sofia.r@edupulse.edu", "Computer Science", "CS-301 Distributed Systems"),
    ("STU-2026-125", "Ethan Brooks", "ethan.brooks@edupulse.edu", "Mechanical Engineering", "ME-312 Thermodynamics II"),
    ("STU-2026-133", "Meera Krishnan", "meera.k@edupulse.edu", "Business Analytics", "BA-118 Predictive Modeling"),
    ("STU-2026-141", "Noah Patel", "noah.patel@edupulse.edu", "Data Science & AI", "DS-210 Machine Learning"),
    ("STU-2026-148", "Hannah Kim", "hannah.kim@edupulse.edu", "Computer Science", "CS-220 Database Internals"),
]


def seed_database():
    """Populate MySQL with starter students & recent attendance, then export spreadsheets."""
    init_db()
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        for code, name, email, dept, course in SAMPLE_STUDENTS:
            cursor.execute(
                """
                INSERT IGNORE INTO students (student_code, name, email, department, course)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (code, name, email, dept, course),
            )

        connection.commit()

        cursor.execute("SELECT id, student_code FROM students ORDER BY id ASC")
        students = cursor.fetchall()

        today = date.today()
        # Seed 5 days of sample attendance history
        for day_offset in range(4, -1, -1):
            att_date = today - timedelta(days=day_offset)
            for idx, student in enumerate(students):
                # Give Sofia & Noah lower attendance so Airflow flags <85% alerts
                if student["student_code"] in ("STU-2026-119", "STU-2026-141") and day_offset % 2 == 0:
                    status = "Absent"
                    check_in = None
                elif (idx + day_offset) % 5 == 0:
                    status = "Late"
                    check_in = "09:14:00"
                else:
                    status = "Present"
                    check_in = "08:52:00"

                cursor.execute(
                    """
                    INSERT IGNORE INTO attendance
                        (student_id, attendance_date, check_in_time, status, remarks)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (student["id"], att_date.isoformat(), check_in, status, "Seeded record"),
                )

        connection.commit()
    finally:
        cursor.close()
        connection.close()

    summary = export_all_spreadsheets()
    print("Database seeded and spreadsheets created:")
    print(summary)


if __name__ == "__main__":
    seed_database()
