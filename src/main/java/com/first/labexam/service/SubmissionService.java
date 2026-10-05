package com.first.labexam.service;

import com.first.labexam.dto.CodeExecutionRequest;
import com.first.labexam.dto.CodeExecutionResult;
import com.first.labexam.dto.SubmissionResponse;
import com.first.labexam.dto.SubmitCodeRequest;
import com.first.labexam.dto.TestCaseDTO;
import com.first.labexam.entity.*;
import com.first.labexam.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional
public class SubmissionService {

    private static final Logger log = LoggerFactory.getLogger(SubmissionService.class);

    private final CodeExecutionService codeExecutionService;
    private final EvaluationService evaluationService;
    private final StudentSubmissionRepository studentSubmissionRepository;
    private final SubmissionRepository submissionRepository;
    private final ExamRepository examRepository;
    private final UserRepository userRepository;
    private final ExamQuestionRepository examQuestionRepository;
    private final QuestionRepository questionRepository;
    private final TestCaseRepository testCaseRepository;

    public SubmissionService(
            CodeExecutionService codeExecutionService,
            EvaluationService evaluationService,
            StudentSubmissionRepository studentSubmissionRepository,
            SubmissionRepository submissionRepository,
            ExamRepository examRepository,
            UserRepository userRepository,
            ExamQuestionRepository examQuestionRepository,
            QuestionRepository questionRepository,
            TestCaseRepository testCaseRepository
    ) {
        this.codeExecutionService = codeExecutionService;
        this.evaluationService = evaluationService;
        this.studentSubmissionRepository = studentSubmissionRepository;
        this.submissionRepository = submissionRepository;
        this.examRepository = examRepository;
        this.userRepository = userRepository;
        this.examQuestionRepository = examQuestionRepository;
        this.questionRepository = questionRepository;
        this.testCaseRepository = testCaseRepository;
    }

    /**
     * 1. Run code strictly against VISIBLE sample test cases (live editor test console).
     * Does NOT record or modify scores in the database.
     */
    @Transactional(readOnly = true)
    public CodeExecutionResult runCode(CodeExecutionRequest request) {
        if (request == null) {
            return CodeExecutionResult.error("Invalid execution request.", 1, 0);
        }

        log.info("Running visible code execution for lang={}", request.getLanguage());

        List<TestCaseDTO> testCaseDTOs = new ArrayList<>();

        // If request includes explicit test cases, filter visible ones
        if (request.getTestCases() != null && !request.getTestCases().isEmpty()) {
            testCaseDTOs = request.getTestCases().stream()
                    .filter(tc -> tc.getIsHidden() == null || !tc.getIsHidden())
                    .collect(Collectors.toList());
        }

        // If no test cases passed, check if question ID is present to fetch visible test cases from DB
        if (testCaseDTOs.isEmpty() && request.getQuestionId() != null) {
            List<TestCase> dbCases = testCaseRepository.findByQuestionId(request.getQuestionId());
            testCaseDTOs = dbCases.stream()
                    .filter(tc -> Boolean.FALSE.equals(tc.getIsHidden()))
                    .map(evaluationService::toDTO)
                    .collect(Collectors.toList());
        }

        // If visible test cases exist, execute code against them
        if (!testCaseDTOs.isEmpty()) {
            return codeExecutionService.executeVisibleTestCases(
                    request.getLanguage(),
                    request.getCode(),
                    testCaseDTOs
            );
        }

        // Fallback to single execution mode with provided stdin
        return codeExecutionService.executeSingle(
                request.getLanguage(),
                request.getCode(),
                request.getStdin()
        );
    }

    /**
     * 2. Final exam code submission: runs code against ALL test cases (visible + hidden),
     * calculates the final score based on pass ratio vs total points, and saves/updates
     * the submission record in DB atomically.
     * Note: Does NOT reveal the score or detailed pass breakdown to the student upon submission.
     */
    public SubmissionResponse submitCode(SubmitCodeRequest request) {
        if (request == null || request.getExamId() == null || request.getStudentId() == null) {
            throw new IllegalArgumentException("Exam ID and Student ID are required for code submission.");
        }

        log.info("Processing final code submission: examId={}, studentId={}, questionId={}",
                request.getExamId(), request.getStudentId(), request.getQuestionId());

        Exam exam = examRepository.findById(request.getExamId())
                .orElseThrow(() -> new RuntimeException("Exam not found with ID: " + request.getExamId()));

        User student = userRepository.findById(request.getStudentId())
                .orElseThrow(() -> new RuntimeException("Student not found with ID: " + request.getStudentId()));

        Question question = null;
        if (request.getQuestionId() != null) {
            question = questionRepository.findById(request.getQuestionId()).orElse(null);
        }

        ExamQuestion examQuestion = null;
        if (request.getQuestionId() != null) {
            examQuestion = examQuestionRepository.findById(request.getQuestionId()).orElse(null);
        }

        // Fetch ALL test cases (visible + hidden) for the target question
        List<TestCaseDTO> allTestCaseDTOs = new ArrayList<>();
        double totalQuestionPoints = 10.0;

        if (question != null) {
            totalQuestionPoints = question.getPoints() != null ? question.getPoints().doubleValue() : 10.0;
        } else if (examQuestion != null && examQuestion.getMarks() != null) {
            totalQuestionPoints = examQuestion.getMarks().doubleValue();
        }

        if (request.getQuestionId() != null) {
            List<TestCase> dbCases = testCaseRepository.findByQuestionId(request.getQuestionId());
            if (!dbCases.isEmpty()) {
                allTestCaseDTOs = dbCases.stream().map(evaluationService::toDTO).collect(Collectors.toList());
            } else if (examQuestion != null && examQuestion.getTestCases() != null && !examQuestion.getTestCases().isEmpty()) {
                allTestCaseDTOs = examQuestion.getTestCases().stream().map(evaluationService::toDTO).collect(Collectors.toList());
            }
        }

        // Run code against ALL test cases
        CodeExecutionResult execResult;
        if (!allTestCaseDTOs.isEmpty()) {
            execResult = codeExecutionService.executeAllTestCases(
                    request.getLanguage(),
                    request.getCode(),
                    allTestCaseDTOs
            );
        } else {
            // If no test cases defined, run single execution
            execResult = codeExecutionService.executeSingle(
                    request.getLanguage(),
                    request.getCode(),
                    request.getInput()
            );
        }

        // Determine score based on pass ratio versus total question points
        int totalCases = allTestCaseDTOs.size();
        int passCount = execResult.getPassCount() != null ? execResult.getPassCount() : 0;
        double finalScore = 0.0;

        String status;
        if (execResult.isTimedOut()) {
            status = "TIME_LIMIT_EXCEEDED";
            finalScore = 0.0;
        } else if (execResult.getExitCode() != 0) {
            status = "COMPILATION_ERROR";
            finalScore = 0.0;
        } else if (totalCases > 0) {
            finalScore = ((double) passCount / totalCases) * totalQuestionPoints;
            status = (passCount == totalCases) ? "PASSED" : "FAILED";
        } else {
            finalScore = (execResult.getExitCode() == 0 && !execResult.isTimedOut()) ? totalQuestionPoints : 0.0;
            status = (execResult.getExitCode() == 0 && !execResult.isTimedOut()) ? "PASSED" : "FAILED";
        }

        log.info("Evaluation complete for student {}: passCount={}/{}, score={}, status={}",
                student.getId(), passCount, totalCases, finalScore, status);

        // 1. Save/Update in `submissions` table atomically
        if (question != null) {
            Optional<Submission> existingSubmission = submissionRepository.findByStudentIdAndQuestionId(
                    student.getId(), question.getId());
            Submission submission = existingSubmission.orElseGet(Submission::new);
            submission.setExam(exam);
            submission.setStudent(student);
            submission.setQuestion(question);
            submission.setSubmittedCode(request.getCode());
            submission.setLanguage(request.getLanguage());
            submission.setScore(finalScore);
            submission.setStatus(status);
            submission.setUpdatedAt(LocalDateTime.now());
            submissionRepository.save(submission);
        }

        // 2. Save/Update in `student_submissions` table atomically
        Optional<StudentSubmission> existingStudentSubmission;
        if (request.getQuestionId() != null) {
            existingStudentSubmission = studentSubmissionRepository.findFirstByExamIdAndStudentIdAndQuestionId(
                    exam.getId(), student.getId(), request.getQuestionId());
        } else if (request.getQuestionIndex() != null) {
            existingStudentSubmission = studentSubmissionRepository.findFirstByExamIdAndStudentIdAndQuestionIndex(
                    exam.getId(), student.getId(), request.getQuestionIndex());
        } else {
            existingStudentSubmission = Optional.empty();
        }

        StudentSubmission studentSubmission = existingStudentSubmission.orElseGet(StudentSubmission::new);
        studentSubmission.setExam(exam);
        studentSubmission.setStudent(student);
        studentSubmission.setQuestion(examQuestion);
        studentSubmission.setQuestionIndex(request.getQuestionIndex());
        studentSubmission.setLanguage(request.getLanguage());
        studentSubmission.setCode(request.getCode());
        studentSubmission.setTerminalOutput(execResult.getStdout());
        studentSubmission.setStatus(status);
        studentSubmission.setSubmittedAt(LocalDateTime.now());
        StudentSubmission savedStudentSub = studentSubmissionRepository.save(studentSubmission);

        // Build clean student response - hide score and test details from student view
        SubmissionResponse response = new SubmissionResponse();
        response.setId(savedStudentSub.getId());
        response.setExamId(exam.getId());
        response.setExamTitle(exam.getTitle());
        response.setStudentId(student.getId());
        response.setStudentName(student.getName());
        response.setStudentEnrollment(student.getEnrollmentNumber());
        if (request.getQuestionId() != null) {
            response.setQuestionId(request.getQuestionId());
        }
        response.setQuestionIndex(request.getQuestionIndex());
        response.setLanguage(request.getLanguage());
        response.setSourceCode(request.getCode());

        // Do NOT disclose score or detailed test results to the student
        response.setStatus("SUBMITTED");
        response.setExecutionOutput("Submitted successfully!");
        response.setScore(null);
        response.setSubmittedAt(savedStudentSub.getSubmittedAt());

        return response;
    }

    /**
     * 3. Fetch all student submissions for an exam (for Professor review).
     * Includes scores and detailed status for evaluation.
     */
    @Transactional(readOnly = true)
    public List<SubmissionResponse> getSubmissionsByExam(Long examId) {
        if (!examRepository.existsById(examId)) {
            throw new RuntimeException("Exam not found with ID: " + examId);
        }

        List<StudentSubmission> studentSubmissions = studentSubmissionRepository.findByExamId(examId);

        return studentSubmissions.stream()
                .map(sub -> {
                    SubmissionResponse response = toSubmissionResponse(sub);
                    if (sub.getQuestion() != null && sub.getStudent() != null) {
                        submissionRepository.findByStudentIdAndQuestionId(sub.getStudent().getId(), sub.getQuestion().getId())
                                .ifPresent(s -> response.setScore(s.getScore()));
                    }
                    return response;
                })
                .collect(Collectors.toList());
    }

    private SubmissionResponse toSubmissionResponse(StudentSubmission sub) {
        SubmissionResponse response = new SubmissionResponse();
        response.setId(sub.getId());
        if (sub.getExam() != null) {
            response.setExamId(sub.getExam().getId());
            response.setExamTitle(sub.getExam().getTitle());
        }
        if (sub.getStudent() != null) {
            response.setStudentId(sub.getStudent().getId());
            response.setStudentName(sub.getStudent().getName());
            response.setStudentEnrollment(sub.getStudent().getEnrollmentNumber());
        }
        if (sub.getQuestion() != null) {
            response.setQuestionId(sub.getQuestion().getId());
        }
        response.setQuestionIndex(sub.getQuestionIndex());
        response.setLanguage(sub.getLanguage());
        response.setSourceCode(sub.getCode());
        response.setExecutionOutput(sub.getTerminalOutput());
        response.setStatus(sub.getStatus());
        response.setSubmittedAt(sub.getSubmittedAt());
        return response;
    }
}
