package com.first.labexam.dto;

import java.util.List;

public class GenerateTestCasesOfflineResponse {

    private boolean success;
    private String message;
    private String source;
    private List<OfflineTestCaseDTO> testCases;

    public GenerateTestCasesOfflineResponse() {
    }

    public GenerateTestCasesOfflineResponse(boolean success, String message, String source, List<OfflineTestCaseDTO> testCases) {
        this.success = success;
        this.message = message;
        this.source = source;
        this.testCases = testCases;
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

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public List<OfflineTestCaseDTO> getTestCases() {
        return testCases;
    }

    public void setTestCases(List<OfflineTestCaseDTO> testCases) {
        this.testCases = testCases;
    }
}
