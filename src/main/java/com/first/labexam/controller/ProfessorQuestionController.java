package com.first.labexam.controller;

import com.first.labexam.dto.GenerateTestCasesOfflineRequest;
import com.first.labexam.dto.GenerateTestCasesOfflineResponse;
import com.first.labexam.service.OllamaAiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class ProfessorQuestionController {

    private final OllamaAiService ollamaAiService;

    public ProfessorQuestionController(OllamaAiService ollamaAiService) {
        this.ollamaAiService = ollamaAiService;
    }

    @PostMapping({"/api/professor/questions/generate-testcases-offline", "/api/questions/generate-testcases-offline"})
    public ResponseEntity<GenerateTestCasesOfflineResponse> generateTestCasesOffline(
            @RequestBody GenerateTestCasesOfflineRequest request
    ) {
        GenerateTestCasesOfflineResponse response = ollamaAiService.generateTestCases(request);
        return ResponseEntity.ok(response);
    }
}
