package com.first.labexam.controller;

import com.first.labexam.dto.CodeExecutionRequest;
import com.first.labexam.dto.CodeExecutionResult;
import com.first.labexam.dto.GenerateTestOutputsRequest;
import com.first.labexam.dto.GenerateTestOutputsResponse;
import com.first.labexam.dto.SaveSubmissionRequest;
import com.first.labexam.dto.SaveSubmissionResponse;
import com.first.labexam.service.CodeExecutionService;
import com.first.labexam.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class CodeExecutionController {

    private final CodeExecutionService codeExecutionService;
    private final StudentService studentService;

    public CodeExecutionController(CodeExecutionService codeExecutionService, StudentService studentService) {
        this.codeExecutionService = codeExecutionService;
        this.studentService = studentService;
    }

    @PostMapping({"/api/exam/code/run", "/api/code/run"})
    @PreAuthorize("hasAnyRole('STUDENT', 'PROFESSOR')")
    public ResponseEntity<CodeExecutionResult> executeCode(@Valid @RequestBody CodeExecutionRequest request) {
        CodeExecutionResult result = codeExecutionService.execute(request);
        return ResponseEntity.ok(result);
    }

    @PostMapping({"/api/professor/questions/generate-outputs", "/api/questions/generate-outputs"})
    public ResponseEntity<GenerateTestOutputsResponse> generateOutputs(@RequestBody GenerateTestOutputsRequest request) {
        GenerateTestOutputsResponse response = codeExecutionService.generateOutputs(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping({"/api/exam/submissions/save", "/api/submissions/save"})
    @PreAuthorize("hasAnyRole('STUDENT', 'PROFESSOR')")
    public ResponseEntity<SaveSubmissionResponse> saveSubmission(@Valid @RequestBody SaveSubmissionRequest request) {
        SaveSubmissionResponse response = studentService.saveSubmission(request);
        return ResponseEntity.ok(response);
    }
}
