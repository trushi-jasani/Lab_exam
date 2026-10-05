package com.first.labexam.dto;

public class GeneratedOutputDTO {

    private String input;
    private String expectedOutput;
    private Long executionTimeMs;
    private String error;

    public GeneratedOutputDTO() {
    }

    public GeneratedOutputDTO(String input, String expectedOutput, Long executionTimeMs, String error) {
        this.input = input;
        this.expectedOutput = expectedOutput;
        this.executionTimeMs = executionTimeMs;
        this.error = error;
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
