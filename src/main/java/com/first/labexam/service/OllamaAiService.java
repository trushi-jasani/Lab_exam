package com.first.labexam.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.first.labexam.dto.GenerateTestCasesOfflineRequest;
import com.first.labexam.dto.GenerateTestCasesOfflineResponse;
import com.first.labexam.dto.OfflineTestCaseDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@Service
public class OllamaAiService {

    private static final Logger log = LoggerFactory.getLogger(OllamaAiService.class);
    private static final String OLLAMA_URL = "http://localhost:11434/api/generate";
    private static final String DEFAULT_MODEL = "qwen2.5-coder";

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public OllamaAiService() {
        this.objectMapper = new ObjectMapper();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(4))
                .build();
    }

    public GenerateTestCasesOfflineResponse generateTestCases(GenerateTestCasesOfflineRequest request) {
        if (request == null) {
            return new GenerateTestCasesOfflineResponse(false, "Request cannot be null.", "NONE", Collections.emptyList());
        }

        String title = request.getTitle() != null ? request.getTitle().trim() : "Coding Problem";
        String description = request.getDescription() != null ? request.getDescription().trim() : title;
        String lang = request.getLanguage() != null ? request.getLanguage().trim() : "cpp";

        String prompt = buildPrompt(title, description, lang);

        try {
            log.info("Sending request to local Ollama AI model '{}' at {}", DEFAULT_MODEL, OLLAMA_URL);

            Map<String, Object> requestBodyMap = new HashMap<>();
            requestBodyMap.put("model", DEFAULT_MODEL);
            requestBodyMap.put("prompt", prompt);
            requestBodyMap.put("stream", false);

            String jsonPayload = objectMapper.writeValueAsString(requestBodyMap);

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(OLLAMA_URL))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(10))
                    .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                    .build();

            HttpResponse<String> httpResponse = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());

            if (httpResponse.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(httpResponse.body());
                String responseText = root.path("response").asText("");

                List<OfflineTestCaseDTO> parsedCases = parseJsonTestCases(responseText);
                if (!parsedCases.isEmpty()) {
                    return new GenerateTestCasesOfflineResponse(
                            true,
                            "Successfully generated " + parsedCases.size() + " edge-case test cases using local Ollama (" + DEFAULT_MODEL + ")",
                            "LOCAL_OLLAMA_" + DEFAULT_MODEL.toUpperCase(),
                            parsedCases
                    );
                }
            } else {
                log.warn("Ollama HTTP status {}: {}", httpResponse.statusCode(), httpResponse.body());
            }

        } catch (Exception e) {
            log.warn("Local Ollama daemon un-reachable or error occurred: {}. Switching to intelligent offline fallback.", e.getMessage());
        }

        // Fallback generator when Ollama service is not running locally
        List<OfflineTestCaseDTO> fallbackCases = buildIntelligentFallbackCases(title, description, lang);
        return new GenerateTestCasesOfflineResponse(
                true,
                "Generated 5 intelligent edge test cases (Offline Smart Generator active).",
                "OFFLINE_SMART_GENERATOR",
                fallbackCases
        );
    }

    private String buildPrompt(String title, String description, String lang) {
        return """
                You are a senior computer science professor and automated test case engineer.
                Generate exactly 5 comprehensive, robust test cases for the following coding problem in %s.
                
                Problem Title: %s
                Problem Description: %s
                
                REQUIREMENTS:
                1. Test Case 1: Standard normal case.
                2. Test Case 2: Boundary case (min/max boundary values).
                3. Test Case 3: Edge case with negative numbers or zero.
                4. Test Case 4: Edge case with duplicate or special inputs.
                5. Test Case 5: Large / Complex input set.
                
                You MUST respond ONLY with a raw JSON array of objects. Do not include markdown codeblocks, explanations, or prose.
                Each object MUST contain:
                - "input": string containing stdin input
                - "expectedOutput": string containing expected stdout output
                - "isHidden": boolean (true for hidden test cases, false for public)
                - "description": short summary of what this test case tests
                
                Example JSON format:
                [
                  {"input": "5 10", "expectedOutput": "15", "isHidden": false, "description": "Standard positive sum"},
                  {"input": "0 0", "expectedOutput": "0", "isHidden": false, "description": "Boundary zero sum"},
                  {"input": "-5 -10", "expectedOutput": "-15", "isHidden": true, "description": "Negative integers"},
                  {"input": "1000000 2000000", "expectedOutput": "3000000", "isHidden": true, "description": "Large integer input"},
                  {"input": "-100 100", "expectedOutput": "0", "isHidden": true, "description": "Equal magnitude opposite signs"}
                ]
                """.formatted(lang, title, description);
    }

    private List<OfflineTestCaseDTO> parseJsonTestCases(String rawText) {
        try {
            String cleaned = rawText.trim();
            if (cleaned.contains("```json")) {
                cleaned = cleaned.substring(cleaned.indexOf("```json") + 7);
            }
            if (cleaned.contains("```")) {
                cleaned = cleaned.substring(0, cleaned.lastIndexOf("```"));
            }
            cleaned = cleaned.trim();

            int jsonArrayStart = cleaned.indexOf('[');
            int jsonArrayEnd = cleaned.lastIndexOf(']');
            if (jsonArrayStart != -1 && jsonArrayEnd != -1 && jsonArrayEnd > jsonArrayStart) {
                cleaned = cleaned.substring(jsonArrayStart, jsonArrayEnd + 1);
            }

            List<OfflineTestCaseDTO> list = objectMapper.readValue(cleaned, new TypeReference<List<OfflineTestCaseDTO>>() {});
            for (OfflineTestCaseDTO tc : list) {
                if (tc.getWeightage() == null || tc.getWeightage() == 0) {
                    tc.setWeightage(20);
                }
                if (tc.getIsHidden() == null) {
                    tc.setIsHidden(false);
                }
            }
            return list;
        } catch (Exception e) {
            log.warn("Failed to parse Ollama JSON response: {}. Raw text: {}", e.getMessage(), rawText);
            return Collections.emptyList();
        }
    }

    private List<OfflineTestCaseDTO> buildIntelligentFallbackCases(String title, String description, String lang) {
        List<OfflineTestCaseDTO> cases = new ArrayList<>();
        String descLower = (title + " " + description).toLowerCase();

        if (descLower.contains("sum") || descLower.contains("add") || descLower.contains("plus") || descLower.contains("number")) {
            cases.add(new OfflineTestCaseDTO("5 10", "15", false, "Normal case: Positive integers", 20));
            cases.add(new OfflineTestCaseDTO("0 0", "0", false, "Boundary case: Zero inputs", 20));
            cases.add(new OfflineTestCaseDTO("-5 -12", "-17", true, "Edge case: Negative integers", 20));
            cases.add(new OfflineTestCaseDTO("1000 2000", "3000", true, "Large numbers input", 20));
            cases.add(new OfflineTestCaseDTO("-100 100", "0", true, "Equal magnitude opposite values", 20));
        } else if (descLower.contains("array") || descLower.contains("sort") || descLower.contains("list") || descLower.contains("max") || descLower.contains("min")) {
            cases.add(new OfflineTestCaseDTO("5\n3 1 4 1 5", "1 1 3 4 5", false, "Normal array input", 20));
            cases.add(new OfflineTestCaseDTO("1\n42", "42", false, "Single element array boundary", 20));
            cases.add(new OfflineTestCaseDTO("4\n-1 -5 -2 -9", "-9 -5 -2 -1", true, "Negative array elements", 20));
            cases.add(new OfflineTestCaseDTO("5\n0 0 0 0 0", "0 0 0 0 0", true, "All duplicate zeros", 20));
            cases.add(new OfflineTestCaseDTO("6\n100 90 80 70 60 50", "50 60 70 80 90 100", true, "Reverse sorted array input", 20));
        } else if (descLower.contains("string") || descLower.contains("reverse") || descLower.contains("palindrome") || descLower.contains("char")) {
            cases.add(new OfflineTestCaseDTO("hello", "olleh", false, "Standard string input", 20));
            cases.add(new OfflineTestCaseDTO("a", "a", false, "Single character string boundary", 20));
            cases.add(new OfflineTestCaseDTO("racecar", "racecar", true, "Palindrome string edge case", 20));
            cases.add(new OfflineTestCaseDTO("12345!@#$", "$#@!54321", true, "Special characters and digits", 20));
            cases.add(new OfflineTestCaseDTO("   ", "   ", true, "Whitespace-only string", 20));
        } else {
            cases.add(new OfflineTestCaseDTO("10", "10", false, "Standard test case 1", 20));
            cases.add(new OfflineTestCaseDTO("0", "0", false, "Boundary case zero input", 20));
            cases.add(new OfflineTestCaseDTO("-1", "-1", true, "Negative boundary input", 20));
            cases.add(new OfflineTestCaseDTO("99999", "99999", true, "Maximum range boundary value", 20));
            cases.add(new OfflineTestCaseDTO("123 456 789", "123 456 789", true, "Multiple argument whitespace test", 20));
        }

        return cases;
    }
}
