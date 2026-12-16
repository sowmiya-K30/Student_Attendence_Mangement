"""
app.py
Main Flask REST API for the Student Attendance Monitoring System.
Provides endpoints for students, attendance records, dashboard summaries,
Kafka attendance streaming, and spreadsheet exports.
"""

from datetime import date, datetime
from decimal import Decimal
from flask import Flask, jsonify, request
from flask_cors import CORS
from mysql.connector import Error, IntegrityError

from config import Config
from db import get_db_connection, init_db
from kafka_producer import send_attendance_event
from spreadsheet_sync import export_all_spreadsheets

app = Flask(__name__)

# Enable CORS so the React frontend (e.g., http://localhost:5173) can call this API
CORS(app)

VALID_STATUSES = {"Present", "Absent", "Late"}


def serialize_row(row):
    """Convert MySQL date/time/timedelta/Decimal objects into JSON-friendly values."""
    cleaned = {}
    for key, value in row.items():
        if isinstance(value, (date, datetime)):
            cleaned[key] = value.isoformat()
        elif isinstance(value, Decimal):
            cleaned[key] = int(value) if value == int(value) else float(value)
        elif value is not None and type(value).__name__ == "timedelta":
            total_seconds = int(value.total_seconds())
            hours, remainder = divmod(total_seconds, 3600)
            minutes, seconds = divmod(remainder, 60)
            cleaned[key] = f"{hours:02d}:{minutes:02d}:{seconds:02d}"
        else:
            cleaned[key] = value
    return cleaned


@app.route("/", methods=["GET"])
def health_check():
    """Simple root endpoint to confirm the Flask server is running."""
    return jsonify({"message": "Student Attendance System API is running"}), 200


@app.route("/api/students", methods=["GET"])
def get_students():
    """Fetch all students, with optional ?department= and ?search= query filters."""
    department = request.args.get("department", "").strip()
    search = request.args.get("search", "").strip()

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = (
            "SELECT id, student_code, name, email, department, course, created_at "
            "FROM students WHERE 1=1"
        )
        params = []

        if department:
            query += " AND department = %s"
            params.append(department)

        if search:
            like_term = f"%{search}%"
            query += " AND (name LIKE %s OR student_code LIKE %s OR email LIKE %s)"
            params.extend([like_term, like_term, like_term])

        query += " ORDER BY id DESC"
        cursor.execute(query, params)
        students = [serialize_row(row) for row in cursor.fetchall()]

        return jsonify({"students": students, "count": len(students)}), 200
    except ValueError as err:
        return jsonify({"error": str(err)}), 500
    except Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None and connection.is_connected():
            connection.close()


@app.route("/api/students", methods=["POST"])
def create_student():
    """Register a new student in the students table."""
    data = request.get_json(silent=True) or {}

    required_fields = ["student_code", "name", "email", "department"]
    missing = [field for field in required_fields if not str(data.get(field, "")).strip()]
    if missing:
        return (
            jsonify({"error": f"Missing required fields: {', '.join(missing)}"}),
            400,
        )

    student_code = str(data["student_code"]).strip()
    name = str(data["name"]).strip()
    email = str(data["email"]).strip()
    department = str(data["department"]).strip()
    course = str(data.get("course", "")).strip()

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            INSERT INTO students (student_code, name, email, department, course)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (student_code, name, email, department, course),
        )
        connection.commit()

        new_id = cursor.lastrowid
        cursor.execute(
            "SELECT id, student_code, name, email, department, course, created_at "
            "FROM students WHERE id = %s",
            (new_id,),
        )
        created_student = serialize_row(cursor.fetchone())

        return jsonify({"message": "Student created", "student": created_student}), 201
    except IntegrityError:
        return (
            jsonify(
                {"error": "A student with that student_code or email already exists."}
            ),
            409,
        )
    except ValueError as err:
        return jsonify({"error": str(err)}), 500
    except Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None and connection.is_connected():
            connection.close()


@app.route("/api/attendance", methods=["GET"])
def get_attendance():
    """Fetch attendance records joined with student details (optional ?date= and ?status=)."""
    target_date = request.args.get("date", "").strip()
    status = request.args.get("status", "").strip()

    if status and status not in VALID_STATUSES:
        return (
            jsonify({"error": "Invalid status. Must be Present, Absent, or Late."}),
            400,
        )

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                a.id,
                a.student_id,
                s.student_code,
                s.name,
                s.email,
                s.department,
                s.course,
                a.attendance_date,
                a.check_in_time,
                a.status,
                a.remarks,
                a.created_at
            FROM attendance a
            INNER JOIN students s ON a.student_id = s.id
            WHERE 1=1
        """
        params = []

        if target_date:
            query += " AND a.attendance_date = %s"
            params.append(target_date)

        if status:
            query += " AND a.status = %s"
            params.append(status)

        query += " ORDER BY a.attendance_date DESC, a.id DESC"
        cursor.execute(query, params)
        records = [serialize_row(row) for row in cursor.fetchall()]

        return jsonify({"attendance": records, "count": len(records)}), 200
    except ValueError as err:
        return jsonify({"error": str(err)}), 500
    except Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None and connection.is_connected():
            connection.close()


@app.route("/api/attendance", methods=["POST"])
def record_attendance():
    """Mark attendance directly in MySQL and refresh the project spreadsheets."""
    data = request.get_json(silent=True) or {}

    student_id = data.get("student_id")
    status = str(data.get("status", "")).strip()
    attendance_date = str(data.get("attendance_date") or date.today().isoformat()).strip()
    check_in_time = data.get("check_in_time")
    remarks = str(data.get("remarks", "")).strip()

    if student_id is None:
        return jsonify({"error": "Missing required field: student_id"}), 400

    if status not in VALID_STATUSES:
        return (
            jsonify({"error": "Invalid status. Must be Present, Absent, or Late."}),
            400,
        )

    try:
        datetime.strptime(attendance_date, "%Y-%m-%d")
    except ValueError:
        return jsonify({"error": "attendance_date must use YYYY-MM-DD format."}), 400

    if status == "Absent":
        check_in_time = None
    elif not check_in_time:
        check_in_time = datetime.now().strftime("%H:%M:%S")

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT id FROM students WHERE id = %s", (student_id,))
        if not cursor.fetchone():
            return jsonify({"error": f"Student with id {student_id} not found."}), 404

        cursor.execute(
            """
            INSERT INTO attendance (student_id, attendance_date, check_in_time, status, remarks)
            VALUES (%s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
                check_in_time = VALUES(check_in_time),
                status = VALUES(status),
                remarks = VALUES(remarks)
            """,
            (student_id, attendance_date, check_in_time, status, remarks),
        )
        connection.commit()

        cursor.execute(
            """
            SELECT
                a.id, a.student_id, s.student_code, s.name, s.department,
                a.attendance_date, a.check_in_time, a.status, a.remarks
            FROM attendance a
            INNER JOIN students s ON a.student_id = s.id
            WHERE a.student_id = %s AND a.attendance_date = %s
            """,
            (student_id, attendance_date),
        )
        created_record = serialize_row(cursor.fetchone())
    except ValueError as err:
        return jsonify({"error": str(err)}), 500
    except Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None and connection.is_connected():
            connection.close()

    # Sync spreadsheet files after saving to MySQL
    try:
        export_all_spreadsheets()
    except Exception:
        pass

    return jsonify({"message": "Attendance recorded", "record": created_record}), 201


@app.route("/api/attendance/stream", methods=["POST"])
def stream_attendance_event():
    """
    Publish a real-time attendance event to Apache Kafka.
    The Kafka consumer worker reads this topic and saves it to MySQL + spreadsheets.
    """
    data = request.get_json(silent=True) or {}
    student_id = data.get("student_id")
    status = str(data.get("status", "")).strip()
    attendance_date = data.get("attendance_date")
    check_in_time = data.get("check_in_time")
    remarks = str(data.get("remarks", "Streamed via API")).strip()

    if student_id is None:
        return jsonify({"error": "Missing required field: student_id"}), 400
    if status not in VALID_STATUSES:
        return (
            jsonify({"error": "Invalid status. Must be Present, Absent, or Late."}),
            400,
        )

    try:
        kafka_result = send_attendance_event(
            student_id=student_id,
            status=status,
            attendance_date=attendance_date,
            check_in_time=check_in_time,
            remarks=remarks,
        )
        return (
            jsonify(
                {
                    "message": "Attendance event published to Kafka",
                    "kafka": kafka_result,
                }
            ),
            202,
        )
    except RuntimeError as err:
        return jsonify({"error": str(err)}), 503


@app.route("/api/reports/export", methods=["GET", "POST"])
def export_spreadsheets_endpoint():
    """Generate/refresh CSV spreadsheets inside Student_Attendance_System/spreadsheets/."""
    try:
        summary = export_all_spreadsheets()
        return jsonify({"message": "Spreadsheets exported", "export": summary}), 200
    except Exception as err:
        return jsonify({"error": f"Failed to export spreadsheets: {err}"}), 500


@app.route("/api/dashboard", methods=["GET"])
def get_dashboard_summary():
    """
    Return aggregated attendance KPIs for the dashboard:
    total_students, present, absent, late, attendance_percentage,
    plus recent attendance records and weekly summary counts.
    """
    target_date = request.args.get("date", date.today().isoformat()).strip()

    try:
        datetime.strptime(target_date, "%Y-%m-%d")
    except ValueError:
        return jsonify({"error": "date must use YYYY-MM-DD format."}), 400

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT COUNT(*) AS total_students FROM students")
        total_students = cursor.fetchone()["total_students"]

        cursor.execute(
            """
            SELECT
                SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present_count,
                SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) AS late_count,
                SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent_count
            FROM attendance
            WHERE attendance_date = %s
            """,
            (target_date,),
        )
        counts = cursor.fetchone()
        present_count = int(counts["present_count"] or 0)
        late_count = int(counts["late_count"] or 0)
        absent_count = int(counts["absent_count"] or 0)

        attended_count = present_count + late_count
        attendance_percentage = (
            round((attended_count / total_students) * 100, 1)
            if total_students > 0
            else 0.0
        )

        cursor.execute(
            """
            SELECT
                a.id, a.student_id, s.student_code, s.name, s.department, s.course,
                a.attendance_date, a.check_in_time, a.status
            FROM attendance a
            INNER JOIN students s ON a.student_id = s.id
            ORDER BY a.attendance_date DESC, a.id DESC
            LIMIT 10
            """
        )
        recent_attendance = [serialize_row(row) for row in cursor.fetchall()]

        cursor.execute(
            """
            SELECT
                attendance_date,
                SUM(CASE WHEN status IN ('Present', 'Late') THEN 1 ELSE 0 END) AS present,
                SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent
            FROM attendance
            GROUP BY attendance_date
            ORDER BY attendance_date DESC
            LIMIT 7
            """
        )
        weekly_rows = [serialize_row(row) for row in cursor.fetchall()]
        weekly_rows.reverse()

        return (
            jsonify(
                {
                    "date": target_date,
                    "total_students": total_students,
                    "present": present_count,
                    "late": late_count,
                    "absent": absent_count,
                    "attendance_percentage": attendance_percentage,
                    "recent_attendance": recent_attendance,
                    "weekly_attendance": weekly_rows,
                }
            ),
            200,
        )
    except ValueError as err:
        return jsonify({"error": str(err)}), 500
    except Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None and connection.is_connected():
            connection.close()


@app.errorhandler(404)
def not_found(_error):
    return jsonify({"error": "Endpoint not found"}), 404


@app.errorhandler(405)
def method_not_allowed(_error):
    return jsonify({"error": "HTTP method not allowed"}), 405


@app.errorhandler(500)
def internal_error(_error):
    return jsonify({"error": "Internal server error"}), 500


if __name__ == "__main__":
    try:
        init_db()
    except Exception as exc:
        print(f"Warning: Database initialization skipped ({exc})")

    app.run(host="0.0.0.0", port=Config.PORT, debug=Config.FLASK_DEBUG)
