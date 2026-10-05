package com.first.labexam.dto;

public class TestCaseDTO {

    private Long id;
    private String input;
    private String expectedOutput;
    private String actualOutput;
    private Boolean passed;
    private Boolean isHidden = false;
    private Integer weightage = 1;
    private Long executionTimeMs;
    private String error;

    public TestCaseDTO() {
    }

    public TestCaseDTO(String input, String expectedOutput, Boolean isHidden, Integer weightage) {
        this.input = input;
        this.expectedOutput = expectedOutput;
        this.isHidden = isHidden != null ? isHidden : false;
        this.weightage = weightage != null ? weightage : 1;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getInput() {
        return input;
    }

    public void setInput(String input) {
        this.input = input;
    }

    public String getExpectedOutput() {
        return expectedOutput;
    }

    public void setExpectedOutput(String expectedOutput) {
        this.expectedOutput = expectedOutput;
    }

    public String getActualOutput() {
        return actualOutput;
    }

    public void setActualOutput(String actualOutput) {
        this.actualOutput = actualOutput;
    }

    public Boolean getPassed() {
        return passed;
    }

    public void setPassed(Boolean passed) {
        this.passed = passed;
    }

    public Boolean getIsHidden() {
        return isHidden;
    }

    public void setIsHidden(Boolean isHidden) {
        this.isHidden = isHidden != null ? isHidden : false;
    }

    public Integer getWeightage() {
        return weightage;
    }

    public void setWeightage(Integer weightage) {
        this.weightage = weightage != null ? weightage : 1;
    }

    public Long getExecutionTimeMs() {
        return executionTimeMs;
    }

    public void setExecutionTimeMs(Long executionTimeMs) {
        this.executionTimeMs = executionTimeMs;
    }

    public String getError() {
        return error;
    }

    public void setError(String error) {
        this.error = error;
    }
}
