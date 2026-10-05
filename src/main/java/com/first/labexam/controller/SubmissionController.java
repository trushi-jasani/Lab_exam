package com.first.labexam.controller;

import com.first.labexam.dto.CodeExecutionRequest;
import com.first.labexam.dto.CodeExecutionResult;
import com.first.labexam.dto.SubmissionResponse;
import com.first.labexam.dto.SubmitCodeRequest;
import com.first.labexam.service.SubmissionService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/submissions")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class SubmissionController {

    private static final Logger log = LoggerFactory.getLogger(SubmissionController.class);

    private final SubmissionService submissionService;

    public SubmissionController(SubmissionService submissionService) {
        this.submissionService = submissionService;
    }

    /**
     * POST /api/submissions/run
     * Executes student code strictly against VISIBLE sample test cases using ProcessBuilder.
     * Enforces 2-second timeout and does NOT record or modify scores in DB.
     */
    @PostMapping("/run")
    public ResponseEntity<CodeExecutionResult> runCode(@Valid @RequestBody CodeExecutionRequest request) {
        log.info("Received request to run code (visible test cases): lang={}", request.getLanguage());
        try {
            CodeExecutionResult result = submissionService.runCode(request);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Error running code: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(CodeExecutionResult.error("Execution error: " + e.getMessage(), 1, 0));
        }
    }

    /**
     * POST /api/submissions/submit
     * Runs student code against ALL test cases (visible + hidden), calculates final score
     * ratio, saves to database atomically, and returns a clean submission response without
     * leaking score or testcase breakdown to the student.
     */
    @PostMapping("/submit")
    public ResponseEntity<SubmissionResponse> submitCode(@Valid @RequestBody SubmitCodeRequest request) {
        log.info("Received final code submission request for examId={}, studentId={}",
                request.getExamId(), request.getStudentId());
        try {
            SubmissionResponse response = submissionService.submitCode(request);
            return ResponseEntity.status(HttpStatus.OK).body(response);
        } catch (IllegalArgumentException e) {
            log.warn("Invalid submission request parameters: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        } catch (Exception e) {
            log.error("Error submitting code: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * GET /api/submissions/exam/{examId}
     * Allows a professor to fetch all student submissions for a specific exam to review answers and scores.
     */
    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<SubmissionResponse>> getSubmissionsByExam(@PathVariable Long examId) {
        log.info("Fetching all student submissions for examId={}", examId);
        try {
            List<SubmissionResponse> submissions = submissionService.getSubmissionsByExam(examId);
            return ResponseEntity.ok(submissions);
        } catch (Exception e) {
            log.error("Error fetching exam submissions for examId={}: {}", examId, e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}
