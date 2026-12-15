import { apiFetch } from "../api/client";

const API_URL = "http://localhost:8080/api";

export const saveDraft = async (examData) => {
    console.log("Sending exam to backend:", examData);
    const response = await apiFetch(`${API_URL}/professor/exams`, {
        method: "POST",
        body: JSON.stringify(examData)
    });
    return response.json();
};

export const updateDraft = async (examId, examData) => {
    const response = await apiFetch(`${API_URL}/professor/exams/${examId}`, {
        method: "PUT",
        body: JSON.stringify(examData)
    });
    return response.json();
};

export const publishExam = async (examId) => {
    const response = await apiFetch(`${API_URL}/professor/exams/${examId}/publish`, {
        method: "POST"
    });
    return response.json();
};

export const getExam = async (examId) => {
    const response = await apiFetch(`${API_URL}/professor/exams/${examId}`);
    return response.json();
};
