const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export function fetchDashboard() {
  return requestJson('/api/dashboard');
}

export function fetchStudents() {
  return requestJson('/api/students');
}

export function createStudent(payload) {
  return requestJson('/api/students', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchAttendance() {
  return requestJson('/api/attendance');
}

export function markAttendance(payload, useKafkaStream = false) {
  const endpoint = useKafkaStream
    ? '/api/attendance/stream'
    : '/api/attendance';
  return requestJson(endpoint, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function exportSpreadsheets() {
  return requestJson('/api/reports/export', {
    method: 'POST',
  });
}

export { API_BASE_URL };
