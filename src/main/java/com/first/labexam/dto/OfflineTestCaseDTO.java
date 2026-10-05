package com.first.labexam.dto;

public class OfflineTestCaseDTO {

    private String input;
    private String expectedOutput;
    private Boolean isHidden;
    private String description;
    private Integer weightage;

    public OfflineTestCaseDTO() {
    }

    public OfflineTestCaseDTO(String input, String expectedOutput, Boolean isHidden, String description, Integer weightage) {
        this.input = input;
        this.expectedOutput = expectedOutput;
        this.isHidden = isHidden;
        this.description = description;
        this.weightage = weightage;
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

    public Boolean getIsHidden() {
        return isHidden;
    }

    public void setIsHidden(Boolean hidden) {
        isHidden = hidden;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getWeightage() {
        return weightage;
    }

    public void setWeightage(Integer weightage) {
        this.weightage = weightage;
    }
}
