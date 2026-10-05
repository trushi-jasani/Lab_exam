package com.first.labexam.dto;

import java.util.Map;

public class SubmitExamRequest {

    private Long studentId;
    private Long examId;
    // Map of question index or question ID string to user's chosen answer string/option label / code
    private Map<String, String> answers;
    // Map of question index or question ID string to captured stdout / terminal snapshot
    private Map<String, String> terminalOutputs;
    // Map of question index or question ID string to code language (e.g., 'cpp', 'html', 'python')
    private Map<String, String> languages;

    public SubmitExamRequest() {
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public Long getExamId() {
        return examId;
    }

    public void setExamId(Long examId) {
        this.examId = examId;
    }

    public Map<String, String> getAnswers() {
        return answers;
    }

    public void setAnswers(Map<String, String> answers) {
        this.answers = answers;
    }

    public Map<String, String> getTerminalOutputs() {
        return terminalOutputs;
    }

    public void setTerminalOutputs(Map<String, String> terminalOutputs) {
        this.terminalOutputs = terminalOutputs;
    }

    public Map<String, String> getLanguages() {
        return languages;
    }

    public void setLanguages(Map<String, String> languages) {
        this.languages = languages;
    }
}
