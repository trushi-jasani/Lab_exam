package com.first.labexam.dto;

public class CodeStreamPayload {

    private Long examId;
    private Long studentId;
    private Long questionId;
    private String code;
    private String language;
    private String lastExecutionOutput;

    public CodeStreamPayload() {
    }

    public CodeStreamPayload(Long examId, Long studentId, Long questionId, String code, String language, String lastExecutionOutput) {
        this.examId = examId;
        this.studentId = studentId;
        this.questionId = questionId;
        this.code = code;
        this.language = language;
        this.lastExecutionOutput = lastExecutionOutput;
    }

    public Long getExamId() {
        return examId;
    }

    public void setExamId(Long examId) {
        this.examId = examId;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getLastExecutionOutput() {
        return lastExecutionOutput;
    }

    public void setLastExecutionOutput(String lastExecutionOutput) {
        this.lastExecutionOutput = lastExecutionOutput;
    }
}
