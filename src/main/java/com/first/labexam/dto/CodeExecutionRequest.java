package com.first.labexam.dto;

import jakarta.validation.constraints.NotBlank;

public class CodeExecutionRequest {

    @NotBlank(message = "Programming language is required")
    private String language;

    @NotBlank(message = "Source code cannot be empty")
    private String code;

    private String stdin;

    private Long questionId;

    private java.util.List<TestCaseDTO> testCases;

    public CodeExecutionRequest() {
    }

    public CodeExecutionRequest(String language, String code, String stdin) {
        this.language = language;
        this.code = code;
        this.stdin = stdin;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getStdin() {
        return stdin;
    }

    public void setStdin(String stdin) {
        this.stdin = stdin;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public java.util.List<TestCaseDTO> getTestCases() {
        return testCases;
    }

    public void setTestCases(java.util.List<TestCaseDTO> testCases) {
        this.testCases = testCases;
    }
}
