# 🎓 EduPulse – Real-Time Student Attendance Monitoring System

<p align="center">
  <strong>A Smart, Web-Based Student Attendance Monitoring and Analytics Platform</strong>
</p>

<p align="center">
  React.js • Python Flask • MySQL • Apache Kafka • Apache Airflow
</p>

---

## 📌 Project Overview

**EduPulse** is a web-based Student Attendance Monitoring System designed to simplify attendance management and provide meaningful insights into student attendance patterns.

The project aims to replace traditional manual attendance management with a centralized digital platform that allows administrators and faculty members to monitor student attendance, manage records, analyze attendance trends, and generate reports.

The system is designed with a modern frontend, a Python-based backend, and a relational database. It also plans to incorporate Apache Kafka for real-time event streaming and Apache Airflow for automated data workflows.

## 🎯 Objectives

- Digitalize the traditional student attendance process.
- Provide centralized student and attendance management.
- Monitor daily student attendance.
- Display attendance statistics through interactive dashboards.
- Reduce manual data-entry errors.
- Generate department-wise and date-wise attendance reports.
- Explore real-time data processing using Apache Kafka.
- Automate data processing workflows using Apache Airflow.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| HTML5 & CSS3 | Web structure and styling |
| JavaScript | Frontend functionality |
| Python | Backend programming |
| Flask | Backend API framework |
| MySQL | Relational database |
| Apache Kafka | Planned real-time event streaming |
| Apache Airflow | Planned workflow orchestration |
| Git & GitHub | Version control |

## 🏗️ System Architecture

The proposed architecture consists of multiple components working together.

```text
          Faculty / Administrator
                    |
                    v
              React.js UI
                    |
                    v
              Flask Backend
                    |
          +---------+---------+
          |                   |
          v                   v
       MySQL             Apache Kafka
     Database          (Event Streaming)
                              |
                              v
                        Kafka Consumer
                              |
                              v
                            MySQL

       Apache Airflow
              |
              v
      Scheduled Data Tasks
              |
              v
       Attendance Reports
              |
              v
       Analytics Dashboard
```

*Note: This represents the proposed architecture. Kafka and Airflow integration is planned and should not be considered operational until implemented and tested.*

## ✨ Key Features

### 1. Attendance Dashboard
- Total student count.
- Present student count.
- Absent student count.
- Overall attendance percentage.
- Weekly attendance visualization.
- Department-wise attendance breakdown.

### 2. Student Management
- Student information management.
- Student record organization.
- Student search functionality.

### 3. Attendance Management
- Daily attendance monitoring.
- Attendance record management.
- Present and absent tracking.
- Attendance history.

### 4. Analytics
- Weekly attendance overview.
- Department-wise attendance analysis.
- Attendance percentage calculation.
- Visual representation of attendance statistics.

### 5. Reports
- Attendance summaries.
- Daily attendance reports.
- Monthly attendance reports (planned).

## 📊 Dashboard Preview

The dashboard is designed with a modern dark-themed interface.

It includes:

- Total Students
- Present Students
- Absent Students
- Attendance Percentage
- Weekly Attendance Overview
- Department Breakdown

The current frontend dashboard uses sample fallback data when the backend is offline. Live database-driven values require successful backend and database integration.

## ⚙️ Technology Integration

### React.js – Frontend

React.js provides the interactive user interface. It displays attendance information, student records, analytics, and reports.

### Python Flask – Backend

Flask is used to develop backend APIs and handle communication between the frontend and database.

### MySQL – Database

MySQL is intended to store structured application data, including student details, department information, and attendance records.

### Apache Kafka – Real-Time Streaming (Planned)

Apache Kafka will be integrated to handle attendance events in real time.

Proposed workflow:

1. Attendance events are generated.
2. A Kafka producer publishes events to a topic.
3. Kafka consumers receive the events.
4. Processed attendance information is stored in MySQL.

### Apache Airflow – Workflow Automation (Planned)

Apache Airflow will be used to schedule and manage automated data-processing workflows.

Proposed tasks:

1. Validate attendance records.
2. Process daily attendance information.
3. Calculate department-wise attendance statistics.
4. Generate daily and monthly summaries.
5. Automate report preparation.

## 📁 Project Structure

The current project is organized into separate frontend and backend directories.

```text
Student_Attendance_System/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
│
├── backend/
│   ├── app.py
│   ├── db.py
│   └── config.py
│
└── README.md
```

*Additional Kafka and Airflow directories and files can be added as those integrations are developed.*

## 🚀 Installation and Setup

### Prerequisites

Install the following software:

- Python 3.x
- Node.js and npm
- MySQL Server
- Visual Studio Code
- Git

Apache Kafka and Apache Airflow will be required when their integrations are implemented.

### Step 1: Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

Navigate into the project:

```bash
cd Student_Attendance_System
```

### Step 2: Start the Frontend

Open a terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the localhost URL displayed in the terminal.

### Step 3: Start the Backend

Open another terminal:

```bash
cd backend
```

Activate the virtual environment if already created:

**Windows PowerShell:**

```powershell
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies using the project's requirements file, if available:

```bash
pip install -r requirements.txt
```

Start the Flask application:

```bash
python app.py
```

### Step 4: Configure MySQL

1. Start the MySQL server.
2. Create or initialize the project database.
3. Configure database credentials in the backend configuration.
4. Initialize the required tables.
5. Verify the Flask database connection.

The exact database name, table definitions, and configuration variable names should match the actual backend implementation.

## 🔄 Planned Data Processing Workflow

The future integrated system will use two different processing approaches.

**Real-Time Processing – Apache Kafka**

Attendance events will be published, consumed, validated, and stored as they arrive.

**Scheduled Processing – Apache Airflow**

Airflow will execute scheduled workflows for data validation, attendance aggregation, and report generation.

Together, these technologies will support real-time attendance monitoring and automated analytics.

## 📌 Implementation Status

Component	Required result
React.js	Frontend working
Flask	Backend APIs working
MySQL	Database connected and storing records
Kafka	Producer and consumer exchanging attendance events
Airflow	DAGs executing successfully
Integration	All components working together
Dashboard	Displays actual database attendance data
Reports	Automated attendance reports generated

## 🔮 Future Enhancements

- QR-code-based student attendance.
- RFID-based attendance tracking.
- Real-time attendance notifications.
- Low-attendance alerts.
- Automated daily and monthly reports.
- Advanced student attendance analytics.
- Kafka-based event processing.
- Airflow-based scheduled ETL pipelines.
- Role-based authentication for administrators and faculty.

## 🎯 Expected Outcomes

EduPulse aims to provide:

- Faster attendance management.
- Centralized student information.
- Improved attendance visibility.
- Automated reporting.
- Better department-level monitoring.
- A scalable foundation for real-time data processing.

## 👩‍💻 Project Information

**Project Name:** EduPulse

**Project Title:** Real-Time Student Attendance Monitoring System

**Developed By:** Sowmiya K.

## 📜 License

This project is developed for academic and learning purposes.

---

<p align="center">
  <strong>EduPulse – Track. Analyze. Inspire.</strong>
  <br/>
  Making Student Attendance Smarter Through Technology.
</p>
