package com.first.labexam.dto;

import java.util.List;

public class QuestionRequest {

    private String questionText;

    private String type;

    private String questionType;

    private Integer marks;

    private String correctAnswer;

    private List<OptionRequest> options;

    private List<TestCaseDTO> testCases;


    public QuestionRequest() {
    }


    public String getQuestionText() {
        return questionText;
    }

    public void setQuestionText(String questionText) {
        this.questionText = questionText;
    }


    public String getType() {
        if (type != null && !type.trim().isEmpty()) {
            return type;
        }
        return questionType;
    }

    public void setType(String type) {
        this.type = type;
        if (this.questionType == null) {
            this.questionType = type;
        }
    }


    public String getQuestionType() {
        if (questionType != null && !questionType.trim().isEmpty()) {
            return questionType;
        }
        return type;
    }

    public void setQuestionType(String questionType) {
        this.questionType = questionType;
        if (this.type == null) {
            this.type = questionType;
        }
    }


    public Integer getMarks() {
        return marks;
    }

    public void setMarks(Integer marks) {
        this.marks = marks;
    }


    public String getCorrectAnswer() {
        return correctAnswer;
    }

    public void setCorrectAnswer(String correctAnswer) {
        this.correctAnswer = correctAnswer;
    }


    public List<OptionRequest> getOptions() {
        return options;
    }

    public void setOptions(List<OptionRequest> options) {
        this.options = options;
    }

    public List<TestCaseDTO> getTestCases() {
        return testCases;
    }

    public void setTestCases(List<TestCaseDTO> testCases) {
        this.testCases = testCases;
    }
}