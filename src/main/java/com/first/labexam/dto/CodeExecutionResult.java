package com.first.labexam.dto;

public class CodeExecutionResult {

    private String output;
    private String error;
    private int exitCode;
    private boolean timedOut;
    private long executionTimeMs;
    private Integer passCount;
    private Integer totalCases;
    private java.util.List<TestCaseDTO> testCaseResults;

    public CodeExecutionResult() {
    }

    public CodeExecutionResult(String output, String error, int exitCode, boolean timedOut) {
        this.output = output;
        this.error = error;
        this.exitCode = exitCode;
        this.timedOut = timedOut;
    }

    public CodeExecutionResult(String output, String error, int exitCode, boolean timedOut, long executionTimeMs) {
        this.output = output;
        this.error = error;
        this.exitCode = exitCode;
        this.timedOut = timedOut;
        this.executionTimeMs = executionTimeMs;
    }

    public static CodeExecutionResult success(String output, long executionTimeMs) {
        return new CodeExecutionResult(output, "", 0, false, executionTimeMs);
    }

    public static CodeExecutionResult error(String error, int exitCode, long executionTimeMs) {
        return new CodeExecutionResult("", error, exitCode, false, executionTimeMs);
    }

    public static CodeExecutionResult timeout(long executionTimeMs) {
        return new CodeExecutionResult("TIME_LIMIT_EXCEEDED", "TIME_LIMIT_EXCEEDED: Program exceeded maximum runtime limit (2.0s per test case).", 124, true, executionTimeMs);
    }

    public String getOutput() {
        return output;
    }

    public String getStdout() {
        return output;
    }

    public void setOutput(String output) {
        this.output = output;
    }

    public String getError() {
        return error;
    }

    public String getStderr() {
        return error;
    }

    public void setError(String error) {
        this.error = error;
    }

    public int getExitCode() {
        return exitCode;
    }

    public void setExitCode(int exitCode) {
        this.exitCode = exitCode;
    }

    public boolean isTimedOut() {
        return timedOut;
    }

    public void setTimedOut(boolean timedOut) {
        this.timedOut = timedOut;
    }

    public long getExecutionTimeMs() {
        return executionTimeMs;
    }

    public void setExecutionTimeMs(long executionTimeMs) {
        this.executionTimeMs = executionTimeMs;
    }

    public Integer getPassCount() {
        return passCount;
    }

    public void setPassCount(Integer passCount) {
        this.passCount = passCount;
    }

    public Integer getTotalCases() {
        return totalCases;
    }

    public void setTotalCases(Integer totalCases) {
        this.totalCases = totalCases;
    }

    public java.util.List<TestCaseDTO> getTestCaseResults() {
        return testCaseResults;
    }

    public void setTestCaseResults(java.util.List<TestCaseDTO> testCaseResults) {
        this.testCaseResults = testCaseResults;
    }
}
