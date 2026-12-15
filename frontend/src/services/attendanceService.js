import { apiFetch } from "../api/client";

const API_URL = "http://localhost:8080/api";

export const getProfessorAttendanceExams = async () => {
    const response = await apiFetch(`${API_URL}/professor/attendance/exams`);
    return response.json();
};

export const getExamAttendanceRoster = async (examId) => {
    const response = await apiFetch(`${API_URL}/professor/attendance/exams/${examId}`);
    return response.json();
};

export const saveExamAttendance = async (examId, marks) => {
    const response = await apiFetch(`${API_URL}/professor/attendance/exams/${examId}`, {
        method: "PUT",
        body: JSON.stringify({ marks })
    });
    return response.json();
};

export const getStudentAttendance = async () => {
    const response = await apiFetch(`${API_URL}/student/attendance`);
    return response.json();
};
