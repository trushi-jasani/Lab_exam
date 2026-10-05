package com.first.labexam.service;

import com.first.labexam.dto.TestCaseDTO;
import com.first.labexam.entity.TestCase;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EvaluationService {

    /**
     * Normalizes stdout output and compares actual vs expected output.
     * Trims leading/trailing whitespace, converts CRLF line breaks, normalizes spaces, and lowers case.
     */
    public boolean compareOutput(String actualStdout, String expectedStdout) {
        if (actualStdout == null && expectedStdout == null) return true;
        if (actualStdout == null || expectedStdout == null) return false;

        String cleanActual = actualStdout.trim().replaceAll("\\r\\n", "\n").replaceAll("\\s+", " ").toLowerCase();
        String cleanExpected = expectedStdout.trim().replaceAll("\\r\\n", "\n").replaceAll("\\s+", " ").toLowerCase();

        return cleanActual.equals(cleanExpected);
    }

    /**
     * Maps a TestCase entity to TestCaseDTO for execution parameters.
     */
    public TestCaseDTO toDTO(TestCase testCase) {
        if (testCase == null) return null;
        TestCaseDTO dto = new TestCaseDTO();
        dto.setId(testCase.getId());
        dto.setInput(testCase.getInput());
        dto.setExpectedOutput(testCase.getExpectedOutput());
        dto.setIsHidden(testCase.getIsHidden());
        dto.setWeightage(testCase.getWeightage());
        return dto;
    }

    /**
     * Evaluates a single test case result and sets passed status.
     */
    public TestCaseDTO evaluate(TestCaseDTO testCaseDTO, String actualStdout, String stderr, boolean timedOut, long executionTimeMs) {
        if (testCaseDTO == null) {
            testCaseDTO = new TestCaseDTO();
        }

        testCaseDTO.setExecutionTimeMs(executionTimeMs);

        if (timedOut) {
            testCaseDTO.setPassed(false);
            testCaseDTO.setActualOutput("");
            testCaseDTO.setError("Time Limit Exceeded (2.0s)");
            return testCaseDTO;
        }

        if (stderr != null && !stderr.trim().isEmpty() && (actualStdout == null || actualStdout.trim().isEmpty())) {
            testCaseDTO.setPassed(false);
            testCaseDTO.setActualOutput("");
            testCaseDTO.setError(stderr);
            return testCaseDTO;
        }

        String outputToCompare = actualStdout != null ? actualStdout : "";
        testCaseDTO.setActualOutput(outputToCompare);

        boolean passed = compareOutput(outputToCompare, testCaseDTO.getExpectedOutput());
        testCaseDTO.setPassed(passed);
        if (!passed && (stderr != null && !stderr.trim().isEmpty())) {
            testCaseDTO.setError(stderr);
        }

        // If test case is hidden, hide input and expected output details for privacy
        if (Boolean.TRUE.equals(testCaseDTO.getIsHidden())) {
            testCaseDTO.setInput("[Hidden Test Case Input]");
            testCaseDTO.setExpectedOutput("[Hidden Test Case Expected Output]");
            if (!passed) {
                testCaseDTO.setActualOutput("[Hidden Test Case Output]");
            }
        }

        return testCaseDTO;
    }
}
