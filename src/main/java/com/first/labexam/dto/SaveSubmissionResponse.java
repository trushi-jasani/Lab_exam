package com.first.labexam.dto;

import java.time.LocalDateTime;

public class SaveSubmissionResponse {

    private boolean success;
    private String message;
    private Long submissionId;
    private LocalDateTime savedAt;

    public SaveSubmissionResponse() {
    }

    public SaveSubmissionResponse(boolean success, String message) {
        this.success = success;
        this.message = message;
        this.savedAt = LocalDateTime.now();
    }

    public SaveSubmissionResponse(boolean success, String message, Long submissionId) {
        this.success = success;
        this.message = message;
        this.submissionId = submissionId;
        this.savedAt = LocalDateTime.now();
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Long getSubmissionId() {
        return submissionId;
    }

    public void setSubmissionId(Long submissionId) {
        this.submissionId = submissionId;
    }

    public LocalDateTime getSavedAt() {
        return savedAt;
    }

    public void setSavedAt(LocalDateTime savedAt) {
        this.savedAt = savedAt;
    }
}
