# Apache Kafka & Apache Airflow Setup Guide (WSL 2 Ubuntu)

This pipeline uses **CSV files inside `spreadsheets/`** directly—no MySQL server required:
- **Kafka Producer/Consumer** inside `backend/` (`kafka_producer.py`, `kafka_consumer.py`)
- **CSV Storage & Sync** inside `backend/spreadsheet_sync.py`
- **Main Airflow DAG** inside `airflow/dags/attendance_main_dag.py`
- **Spreadsheets Folder** inside `spreadsheets/` (`students_roster.csv`, `student_attendance_records.csv`, `daily_attendance_summary.csv`, `low_attendance_alerts.csv`)

---

## 1. Sync / Verify Spreadsheets (Windows PowerShell)
```powershell
cd D:\HCL\Student_Attendance_System\backend
.\.venv\Scripts\python.exe spreadsheet_sync.py
```

---

## 2. Run Apache Kafka (WSL 2 Ubuntu)
Open **Ubuntu (WSL 2)** (`wsl -d Ubuntu`) and download/start Kafka in KRaft mode (no Zookeeper needed):
```bash
wget https://downloads.apache.org/kafka/3.8.1/kafka_2.13-3.8.1.tgz
tar -xzf kafka_2.13-3.8.1.tgz
cd kafka_2.13-3.8.1

# Format storage once
KAFKA_CLUSTER_ID="$(bin/kafka-storage.sh random-uuid)"
bin/kafka-storage.sh format -t $KAFKA_CLUSTER_ID -c config/kraft/server.properties

# Start Kafka broker
bin/kafka-server-start.sh config/kraft/server.properties
```

Then in PowerShell, start the **Kafka Consumer** (writes incoming events directly to `spreadsheets/`):
```powershell
cd D:\HCL\Student_Attendance_System\backend
.\.venv\Scripts\python.exe kafka_consumer.py
```

Send a live test event via **Kafka Producer**:
```powershell
cd D:\HCL\Student_Attendance_System\backend
.\.venv\Scripts\python.exe kafka_producer.py
```

---

## 3. Run Apache Airflow (WSL 2 Ubuntu)
Inside **Ubuntu (WSL 2)**:
```bash
python3 -m venv ~/airflow_venv
source ~/airflow_venv/bin/activate
pip install apache-airflow python-dotenv

# Point Airflow to your project's dags folder
export AIRFLOW__CORE__DAGS_FOLDER=/mnt/d/HCL/Student_Attendance_System/airflow/dags
export AIRFLOW__CORE__LOAD_EXAMPLES=False

airflow standalone
```
Then open `http://localhost:8080` and trigger **`student_attendance_pipeline`**.
