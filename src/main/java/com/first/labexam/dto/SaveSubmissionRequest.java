package com.first.labexam.dto;

import jakarta.validation.constraints.NotNull;
import java.util.Map;

public class SaveSubmissionRequest {

    @NotNull(message = "Exam ID is required")
    private Long examId;

    private Long studentId;

    private Long questionId;

    private Integer questionIndex;

    private String language;

    private String code;

    private String terminalOutput;

    private Map<String, String> answers;

    public SaveSubmissionRequest() {
    }

    public SaveSubmissionRequest(Long examId, Long studentId, Integer questionIndex, String language, String code, String terminalOutput) {
        this.examId = examId;
        this.studentId = studentId;
        this.questionIndex = questionIndex;
        this.language = language;
        this.code = code;
        this.terminalOutput = terminalOutput;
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

    public Integer getQuestionIndex() {
        return questionIndex;
    }

    public void setQuestionIndex(Integer questionIndex) {
        this.questionIndex = questionIndex;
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

    public String getTerminalOutput() {
        return terminalOutput;
    }

    public void setTerminalOutput(String terminalOutput) {
        this.terminalOutput = terminalOutput;
    }

    public Map<String, String> getAnswers() {
        return answers;
    }

    public void setAnswers(Map<String, String> answers) {
        this.answers = answers;
    }
}
