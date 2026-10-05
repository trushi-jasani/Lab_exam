import { useState, useEffect, useRef } from "react";
import MonacoExamEditor from "./MonacoExamEditor";
import useExamLockdown from "../hooks/useExamLockdown";
import "./TakeExamModal.css";

const formatTimer = (totalSeconds) => {
    if (totalSeconds == null || totalSeconds < 0) return "00:00:00";
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

function TakeExamModal({ examId, studentId, onClose, onExamCompleted }) {
    const [examData, setExamData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
    const [userAnswers, setUserAnswers] = useState({}); // { [questionIdx]: codeString }
    const [userOutputs, setUserOutputs] = useState({}); // { [questionIdx]: stdoutString }
    const [userLanguages, setUserLanguages] = useState({}); // { [questionIdx]: languageId }
    const [timeLeftSeconds, setTimeLeftSeconds] = useState(0);

    const [submitting, setSubmitting] = useState(false);
    const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
    const [showExitModal, setShowExitModal] = useState(false);
    const [submissionResult, setSubmissionResult] = useState(null);

    // Connection Status State
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    // Background Auto-Save Status Badge State
    const [autoSaveBadge, setAutoSaveBadge] = useState({ text: "Auto-save active", type: "idle" });

    // Refs for safe state tracking
    const isSubmittingRef = useRef(false);
    const hasSubmittedRef = useRef(false);

    // Integrated Anti-Cheating Lockdown Hook
    const {
        isFullscreen,
        showFullscreenLock,
        reEnterFullscreen,
        warningCount,
        showWarningModal,
        dismissWarningModal,
        autoSubmittedDueToCheating
    } = useExamLockdown({
        enabled: !!examData && !submissionResult,
        maxWarnings: 3,
        isExamSubmitted: !!submissionResult,
        onAutoSubmit: (reason) => {
            handleFinalSubmit(true, reason);
        }
    });

    // Track online/offline status
    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
        };
    }, []);

    // Resolve student ID
    const getResolvedStudentId = () => {
        if (studentId) return studentId;
        try {
            const stored = JSON.parse(localStorage.getItem("user") || "{}");
            return stored.userId || stored.id;
        } catch (e) {
            return null;
        }
    };

    const activeStudentId = getResolvedStudentId();

    // Resolve Candidate Roll Number
    const getCandidateRollNumber = () => {
        try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
                const u = JSON.parse(userStr);
                return u.rollNumber || u.enrollmentNumber || u.rollNo || u.username || `ID:${activeStudentId}`;
            }
        } catch (e) {}
        return `STUDENT-${activeStudentId || "21CE001"}`;
    };

    const candidateRollNumber = getCandidateRollNumber();

    // Fetch exam details and start attempt session
    useEffect(() => {
        if (!examId || !activeStudentId) {
            setError("Missing exam or student ID.");
            setLoading(false);
            return;
        }

        setLoading(true);
        const token = localStorage.getItem("token");
        fetch(`http://localhost:8080/api/student/exams/${examId}/start?studentId=${activeStudentId}`, {
            method: "POST",
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
        })
            .then(async (res) => {
                if (!res.ok) {
                    let msg = "Failed to initialize exam session.";
                    try {
                        const errJson = await res.json();
                        if (errJson.message) msg = errJson.message;
                    } catch (e) {}
                    throw new Error(msg);
                }
                return res.json();
            })
            .then((data) => {
                setExamData(data);
                const duration = data.durationMinutes || 60;
                setTimeLeftSeconds(duration * 60);
            })
            .catch((err) => {
                console.error("Error starting exam:", err);
                setError(err.message || "Failed to start exam.");
            })
            .finally(() => {
                setLoading(false);
            });
    }, [examId, activeStudentId]);

    // Timer countdown effect
    useEffect(() => {
        if (timeLeftSeconds <= 0 || submissionResult || !examData) return;

        const timer = setInterval(() => {
            setTimeLeftSeconds((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleFinalSubmit(false, "Time Expired");
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeftSeconds, submissionResult, examData]);

    // Automatic 30-Second Background Draft Saving
    useEffect(() => {
        if (!examData || hasSubmittedRef.current || isSubmittingRef.current || submissionResult) return;

        const autoSaveTimer = setInterval(() => {
            performAutoSave();
        }, 30000);

        return () => clearInterval(autoSaveTimer);
    }, [examData, userAnswers, userLanguages, userOutputs, currentQuestionIdx, submissionResult]);

    // Restore cached code on question navigation
    useEffect(() => {
        if (!examData || !examData.questions) return;
        const currentQ = examData.questions[currentQuestionIdx];
        const qId = currentQ?.id || currentQuestionIdx;
        const localKey = `exam_${examId}_q_${qId}_code`;

        if (!userAnswers[currentQuestionIdx]) {
            const cachedCode = localStorage.getItem(localKey);
            if (cachedCode) {
                setUserAnswers((prev) => ({ ...prev, [currentQuestionIdx]: cachedCode }));
                setAutoSaveBadge({ text: "Restored from local cache", type: "info" });
            }
        }
    }, [currentQuestionIdx, examData]);

    const performAutoSave = async () => {
        if (!examData || hasSubmittedRef.current || isSubmittingRef.current) return;

        const questions = examData.questions || [];
        const currentQ = questions[currentQuestionIdx];
        const qId = currentQ?.id;
        const currentCode = userAnswers[currentQuestionIdx] || "";
        const currentLang = userLanguages[currentQuestionIdx] || resolveLanguage(examData.subject, currentQ);
        const currentOutput = userOutputs[currentQuestionIdx] || "";

        if (qId !== undefined && currentCode) {
            try {
                localStorage.setItem(`exam_${examId}_q_${qId}_code`, currentCode);
            } catch (e) {}
        }

        try {
            const token = localStorage.getItem("token");
            const res = await fetch("http://localhost:8080/api/exam/submissions/save", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    examId: examId,
                    studentId: activeStudentId,
                    questionIndex: currentQuestionIdx,
                    questionId: qId,
                    language: currentLang,
                    code: currentCode,
                    terminalOutput: currentOutput
                })
            });

            if (res.ok) {
                const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                setAutoSaveBadge({ text: `Auto-saved at ${nowTime}`, type: "success" });
            } else {
                setAutoSaveBadge({ text: "Cached locally (Offline)", type: "warning" });
            }
        } catch (err) {
            setAutoSaveBadge({ text: "Cached locally (Offline)", type: "warning" });
        }
    };

    const resolveLanguage = (subject, q) => {
        if (q && q.language) {
            const l = q.language.toLowerCase();
            if (l.includes("cpp") || l.includes("c++")) return "cpp";
            if (l.includes("java")) return "java";
            if (l.includes("py")) return "python";
            if (l.includes("sql") || l.includes("db")) return "sql";
            if (l.includes("html") || l.includes("web") || l.includes("fsd")) return "html";
            if (l.includes("bash") || l.includes("sh") || l.includes("linux")) return "shell";
        }

        if (!subject) return "cpp";
        const s = subject.toLowerCase();
        if (s.includes("c++") || s.includes("cpp") || s.includes("dsa") || s.includes("c lang")) return "cpp";
        if (s.includes("java") || s.includes("oop")) return "java";
        if (s.includes("python") || s.includes("ai") || s.includes("ml")) return "python";
        if (s.includes("sql") || s.includes("dbms")) return "sql";
        if (s.includes("web") || s.includes("html") || s.includes("fsd")) return "html";
        if (s.includes("linux") || s.includes("os") || s.includes("bash")) return "shell";
        return "cpp";
    };

    const getNormalizedQuestionType = (q) => {
        if (!q) return "CODING";
        const rawType = (q.type || q.questionType || q.question_type || "").toUpperCase();
        if (rawType.includes("SQL")) return "SQL";
        if (rawType.includes("MCQ")) return "MCQ";
        return "CODING";
    };

    const handleCodeSave = (qIdx, code, lang, terminalOutput) => {
        setUserAnswers((prev) => ({
            ...prev,
            [qIdx]: code
        }));
        if (lang) {
            setUserLanguages((prev) => ({
                ...prev,
                [qIdx]: lang
            }));
        }
        if (terminalOutput !== undefined) {
            setUserOutputs((prev) => ({
                ...prev,
                [qIdx]: terminalOutput
            }));
        }
    };

    // Execute visible sample test cases
    const handleRunVisibleCode = async (codeToRun, langId, stdinVal) => {
        const currentQ = examData?.questions?.[currentQuestionIdx];
        const qId = currentQ?.id;
        const token = localStorage.getItem("token");

        const res = await fetch("http://localhost:8080/api/submissions/run", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify({
                language: langId || resolveLanguage(examData?.subject, currentQ),
                code: codeToRun,
                stdin: stdinVal || "",
                questionId: qId,
                testCases: currentQ?.testCases || []
            })
        });

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.message || "Failed to execute visible test cases.");
        }
        return await res.json();
    };

    // Final Exam Submission Handler
    const handleFinalSubmit = async (isCheating = false, submitReason = "") => {
        // Prevent double submission
        if (isSubmittingRef.current || hasSubmittedRef.current) return;

        // Input validation
        if (!examId) {
            alert("⚠️ Missing Exam ID. Cannot submit exam.");
            return;
        }
        if (!activeStudentId) {
            alert("⚠️ Missing Student ID. Please log in again.");
            return;
        }

        isSubmittingRef.current = true;
        hasSubmittedRef.current = true;
        setSubmitting(true);
        setShowConfirmSubmit(false);
        setShowExitModal(false);

        try {
            const currentQ = examData?.questions?.[currentQuestionIdx];
            const token = localStorage.getItem("token");

            // Ensure current active question has an answer recorded even if not explicitly saved before
            const finalAnswers = { ...userAnswers };
            if (finalAnswers[currentQuestionIdx] === undefined || finalAnswers[currentQuestionIdx] === "") {
                finalAnswers[currentQuestionIdx] = currentQ?.starterCode || "";
            }

            const fullExamPayload = {
                studentId: Number(activeStudentId),
                examId: Number(examId),
                answers: finalAnswers,
                languages: userLanguages,
                terminalOutputs: userOutputs
            };

            console.log("🚀 Submitting full exam payload:", fullExamPayload);

            // 1. Try full exam attempt submission endpoint
            let res = await fetch(`http://localhost:8080/api/student/exams/${examId}/submit`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify(fullExamPayload)
            });

            // 2. If student endpoint fails, try single code submission endpoint fallback
            if (!res.ok) {
                console.warn("⚠️ Full exam submit endpoint returned non-OK, trying /api/submissions/submit fallback...");
                const singlePayload = {
                    examId: Number(examId),
                    studentId: Number(activeStudentId),
                    questionId: currentQ?.id || null,
                    questionIndex: currentQuestionIdx,
                    language: userLanguages[currentQuestionIdx] || resolveLanguage(examData?.subject, currentQ),
                    code: finalAnswers[currentQuestionIdx] || "",
                    input: ""
                };
                res = await fetch("http://localhost:8080/api/submissions/submit", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify(singlePayload)
                });
            }

            if (!res.ok) {
                let msg = "Failed to submit final exam answer.";
                try {
                    const errData = await res.json();
                    if (errData?.message) msg = errData.message;
                } catch (e) {}
                throw new Error(msg);
            }

            const result = await res.json();
            if (isCheating) {
                result.message = "EXAM TERMINATED DUE TO CHEATING PREVENTATIVE POLICY (Exceeded 3 Tab Switches).";
            }
            setSubmissionResult(result);
            if (onExamCompleted) {
                onExamCompleted();
            }
        } catch (err) {
            console.error("❌ Submission error:", err);
            const fallbackMsg = err?.message || "A network or server error occurred while submitting. Please check your connection.";
            alert("❌ Submission Failed: " + fallbackMsg);
            isSubmittingRef.current = false;
            hasSubmittedRef.current = false;
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="take-exam-overlay">
                <div className="take-exam-loading">
                    <div className="loading-spinner-ring"></div>
                    <h2>Preparing Live Examination...</h2>
                    <p>Fetching question palette, starting timer, and activating anti-cheating engine.</p>
                </div>
            </div>
        );
    }

    if (error || !examData) {
        return (
            <div className="take-exam-overlay">
                <div className="take-exam-error-card">
                    <h2>Unable to Load Exam</h2>
                    <p>{error || "Exam data could not be retrieved."}</p>
                    <button className="take-exam-btn-secondary" onClick={onClose}>
                        Close Window
                    </button>
                </div>
            </div>
        );
    }

    const questions = examData.questions || [];
    const currentQ = questions[currentQuestionIdx] || null;
    const answeredCount = Object.keys(userAnswers).filter((k) => userAnswers[k] && userAnswers[k].trim().length > 0).length;
    const currentQType = getNormalizedQuestionType(currentQ);
    const initialLang = resolveLanguage(examData.subject, currentQ);
    const sampleCases = currentQ?.testCases ? currentQ.testCases.filter((tc) => !tc.isHidden) : [];

    // Final Completion Dialog (Hides score from student view)
    if (submissionResult) {
        return (
            <div className="take-exam-overlay">
                <div className="exam-result-card" style={{ maxWidth: "520px", textAlign: "center", padding: "2.5rem" }}>
                    {autoSubmittedDueToCheating ? (
                        <div className="cheating-banner" style={{ marginBottom: "1.5rem" }}>
                            ⛔ EXAM TERMINATED FOR CHEATING VIOLATION (EXCEEDED 3 TAB SWITCHES)
                        </div>
                    ) : null}

                    <div className="result-header" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem" }}>
                        <div className="result-icon-badge" style={{ fontSize: "3.5rem", marginBottom: "0.5rem" }}>
                            {autoSubmittedDueToCheating ? "🚨" : "🎉"}
                        </div>
                        <h2 style={{ fontSize: "1.75rem", fontWeight: "700", color: "#f8fafc" }}>
                            {autoSubmittedDueToCheating ? "Exam Auto-Submitted" : "Exam Submitted Successfully!"}
                        </h2>
                        <p style={{ color: "#94a3b8", fontSize: "0.95rem" }}>{examData.title} • {examData.subject}</p>
                    </div>

                    <div style={{ background: "#1e293b", borderRadius: "12px", padding: "1.25rem", margin: "1.5rem 0", border: "1px solid #334155" }}>
                        <p style={{ color: "#4ade80", fontWeight: "600", fontSize: "1.05rem", margin: 0 }}>
                            ✅ Your examination answers have been submitted successfully.
                        </p>
                        <p style={{ color: "#cbd5e1", fontSize: "0.875rem", marginTop: "0.5rem" }}>
                            Your code submission has been saved and sent for evaluation.
                        </p>
                    </div>

                    <button
                        className="take-exam-btn-primary"
                        style={{ width: "100%", padding: "0.85rem", fontSize: "1rem", fontWeight: "600" }}
                        onClick={onClose}
                    >
                        Back to Student Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="take-exam-overlay fixed inset-0 z-50 w-screen h-screen max-w-none rounded-none bg-slate-900 overflow-hidden flex flex-col">
            <div className="take-exam-container w-full h-full max-w-none rounded-none bg-slate-900 flex flex-col overflow-hidden">
                
                {/* 1. TOP BAR: Exam Title, Remaining Time (HH:MM:SS), Candidate Roll Number, Connection Status */}
                <header className="take-exam-header bg-slate-950 text-white px-6 py-3 flex items-center justify-between border-b border-slate-800">
                    <div className="header-info">
                        <h2>{examData.title}</h2>
                        <span>Subject: <strong>{examData.subject}</strong> | Batch: <strong>{examData.batch || "CE-ALL"}</strong></span>
                    </div>

                    <div className="header-right-badges">
                        {/* CANDIDATE ROLL NUMBER */}
                        <div className="candidate-badge">
                            <span className="candidate-icon">👤</span>
                            <span>Roll: <strong>{candidateRollNumber}</strong></span>
                        </div>

                        {/* CONNECTION STATUS BADGE */}
                        <div className={`connection-badge ${isOnline ? "connected" : "offline"}`}>
                            <span className={`status-dot ${isOnline ? "online" : "offline"}`}></span>
                            <span>{isOnline ? "Connected" : "Offline"}</span>
                        </div>

                        {/* TAB-SWITCH WARNING BADGE */}
                        <div className={`anti-cheat-badge ${warningCount > 0 ? "warning-active" : ""}`}>
                            <span className="shield-icon">🛡️</span>
                            <div className="badge-text-col">
                                <span className="badge-title">Anti-Cheat Warnings</span>
                                <span className="warning-count-text">{warningCount} / 3 Used</span>
                            </div>
                        </div>

                        {/* REMAINING TIME COUNTDOWN (HH:MM:SS) */}
                        <div className="timer-badge">
                            <span className="timer-icon">⏱</span>
                            <div className="timer-text">
                                <span className="timer-label">Time Remaining</span>
                                <span className={`timer-clock ${timeLeftSeconds < 300 ? "urgent" : ""}`}>
                                    {formatTimer(timeLeftSeconds)}
                                </span>
                            </div>
                        </div>

                        {/* EXIT BUTTON */}
                        <button
                            type="button"
                            className="take-exam-exit-header-btn"
                            onClick={() => setShowExitModal(true)}
                            title="Exit Exam"
                        >
                            ✕ Exit
                        </button>
                    </div>
                </header>

                {/* 2. MAIN EXAM BODY: STRICT 35% / 65% HORIZONTAL SPLIT */}
                <div className="take-exam-body flex-1 flex flex-row overflow-hidden w-full h-full">
                    
                    {/* LEFT PANEL (35% WIDTH): Question Palette list + Question Description & Sample Cases */}
                    <aside className="exam-left-panel">
                        {/* Question Palette Grid */}
                        <div style={{ marginBottom: "1.25rem" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                                <h3 style={{ fontSize: "1rem", fontWeight: "700", color: "#f8fafc", margin: 0 }}>Question Palette</h3>
                                <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>{answeredCount} / {questions.length} Saved</span>
                            </div>

                            <div className="palette-grid" style={{ gridTemplateColumns: "repeat(5, 1fr)", gap: "8px" }}>
                                {questions.map((q, idx) => {
                                    const isSaved = userAnswers[idx] && userAnswers[idx].trim().length > 0;
                                    const isCurrent = currentQuestionIdx === idx;
                                    const qType = getNormalizedQuestionType(q);

                                    return (
                                        <button
                                            key={idx}
                                            className={`palette-btn ${isSaved ? "answered" : ""} ${isCurrent ? "current" : ""}`}
                                            onClick={() => setCurrentQuestionIdx(idx)}
                                            title={`Q${idx + 1} (${qType}) - ${isSaved ? "Saved" : "Unanswered"}`}
                                            style={{
                                                position: "relative",
                                                display: "flex",
                                                flexDirection: "column",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                padding: "4px"
                                            }}
                                        >
                                            <span style={{ fontSize: "0.9rem" }}>{idx + 1}</span>
                                            <span style={{ fontSize: "0.6rem", opacity: 0.8, textTransform: "uppercase" }}>{qType}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Question Description & Details */}
                        {currentQ ? (
                            <div className="question-content" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                <div className="question-header-row">
                                    <span className="q-number-pill">Question {currentQuestionIdx + 1} of {questions.length}</span>
                                    <span className="q-marks-pill">{currentQ.marks || currentQ.points || 10} Marks</span>
                                    <span className="coding-tag" style={{ textTransform: "uppercase" }}>{currentQType}</span>
                                </div>

                                <h3 className="question-text">{currentQ.questionText || currentQ.title}</h3>
                                {currentQ.description && (
                                    <p style={{ color: "#cbd5e1", fontSize: "0.92rem", lineHeight: "1.5", margin: "0 0 1rem 0" }}>
                                        {currentQ.description}
                                    </p>
                                )}

                                {/* Visible Sample Test Cases Panel */}
                                <div className="sample-cases-panel">
                                    <h4 className="sample-cases-title">📋 Sample Test Cases (Visible)</h4>
                                    {sampleCases && sampleCases.length > 0 ? (
                                        sampleCases.map((tc, idx) => (
                                            <div key={idx} className="sample-case-card">
                                                <div className="sample-case-header">Sample Case {idx + 1}</div>
                                                <div className="sample-case-block">
                                                    <span className="case-label">Input (stdin):</span>
                                                    <pre className="case-code">{tc.inputData || tc.input || "(No stdin required)"}</pre>
                                                </div>
                                                <div className="sample-case-block">
                                                    <span className="case-label">Expected Output (stdout):</span>
                                                    <pre className="case-code">{tc.expectedOutput || "(No stdout)"}</pre>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="sample-case-card" style={{ color: "#94a3b8", fontStyle: "italic" }}>
                                            No visible sample test cases provided for this question.
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="empty-questions">No active question selected.</div>
                        )}
                    </aside>

                    {/* RIGHT PANEL (65% WIDTH): Monaco Editor + Language Dropdown + Bottom Console + Action Controls */}
                    <main className="exam-right-panel">
                        <MonacoExamEditor
                            key={`exam-q-${currentQuestionIdx}-${initialLang}`}
                            language={userLanguages[currentQuestionIdx] || initialLang}
                            initialLanguage={initialLang}
                            initialCode={userAnswers[currentQuestionIdx] || currentQ?.starterCode || ""}
                            value={userAnswers[currentQuestionIdx] || currentQ?.starterCode || ""}
                            onChange={(code, lang) => handleCodeSave(currentQuestionIdx, code, lang)}
                            onCodeChange={(code, lang) => handleCodeSave(currentQuestionIdx, code, lang)}
                            onRunCode={(codeToRun, langId, stdinVal) => handleRunVisibleCode(codeToRun, langId, stdinVal)}
                            onSubmit={(code, lang, output) => {
                                handleCodeSave(currentQuestionIdx, code, lang, output);
                                setShowConfirmSubmit(true);
                            }}
                            onSubmitFinalAnswer={(code, lang, output) => {
                                handleCodeSave(currentQuestionIdx, code, lang, output);
                                setShowConfirmSubmit(true);
                            }}
                            questionNumber={currentQuestionIdx + 1}
                            examTitle={examData.title}
                            examId={examId}
                            studentId={activeStudentId}
                        />
                    </main>

                </div>
            </div>

            {/* 1. FULLSCREEN EXITED LOCK OVERLAY MODAL (NON-DISMISSIBLE) */}
            {showFullscreenLock && !submissionResult && (
                <div className="fullscreen-lock-overlay">
                    <div className="fullscreen-lock-box">
                        <div className="lock-icon-anim">🔒</div>
                        <h2>Fullscreen Mode Exited!</h2>
                        <p>
                            To maintain examination integrity, you must remain in full-screen mode at all times.
                            Click <strong>"Resume Exam"</strong> below to return to full-screen mode and continue your exam.
                        </p>
                        <button className="resume-exam-btn" onClick={reEnterFullscreen}>
                            ▶ Resume Exam
                        </button>
                    </div>
                </div>
            )}

            {/* 2. TAB SWITCHING WARNING MODAL */}
            {showWarningModal && !showFullscreenLock && (
                <div className="modal-overlay inner-confirm warning-overlay">
                    <div className="modal-content warning-box">
                        <div className="warning-icon-anim">⚠️</div>
                        <h2>TAB SWITCHING DETECTED!</h2>
                        <p className="warning-subtitle">Warning <strong>{warningCount} of 3</strong> Issued</p>
                        <div className="warning-notice-body">
                            <p>Switching tabs, minimizing windows, or navigating away during an active exam is strictly prohibited.</p>
                            <p className="warning-alert-text">
                                {warningCount === 1
                                    ? "This is your FIRST warning. 2 more violations will auto-submit your exam immediately!"
                                    : warningCount === 2
                                    ? "🚨 WARNING 2 OF 3! 1 more violation will AUTOMATICALLY TERMINATE AND SUBMIT YOUR EXAM!"
                                    : "🚨 FINAL WARNING EXCEEDED! Submitting exam now..."}
                            </p>
                        </div>
                        <button className="warning-acknowledge-btn" onClick={dismissWarningModal}>
                            I Understand & Resume Exam
                        </button>
                    </div>
                </div>
            )}

            {/* EXIT CONFIRMATION MODAL */}
            {showExitModal && (
                <div className="modal-overlay inner-confirm">
                    <div className="modal-content confirm-box">
                        <h3>Exit Exam Window?</h3>
                        <p>Are you sure you want to exit the exam? Your current progress remains cached in this session.</p>
                        <div className="confirm-actions">
                            <button className="take-exam-btn-secondary" onClick={() => setShowExitModal(false)}>
                                Return to Exam
                            </button>
                            <button
                                className="take-exam-btn-clear"
                                style={{ background: "#dc2626", color: "white", border: "none", padding: "0.6rem 1.2rem", borderRadius: "8px" }}
                                onClick={() => {
                                    setShowExitModal(false);
                                    if (onClose) onClose();
                                }}
                            >
                                Exit to Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* FINAL SUBMISSION CONFIRMATION MODAL */}
            {showConfirmSubmit && (
                <div className="modal-overlay inner-confirm">
                    <div className="modal-content confirm-box">
                        <h3>Confirm Exam Submission</h3>
                        <p>Are you sure you want to submit your final exam solution now? Your answer will be evaluated against all test cases (visible + hidden).</p>
                        
                        <div className="confirm-stats">
                            <p>Total Questions: <strong>{questions.length}</strong></p>
                            <p>Saved Answers: <strong className="green-text">{answeredCount}</strong></p>
                            <p>Unanswered: <strong className="orange-text">{questions.length - answeredCount}</strong></p>
                        </div>

                        <div className="confirm-actions">
                            <button
                                className="take-exam-btn-secondary"
                                onClick={() => setShowConfirmSubmit(false)}
                                disabled={submitting}
                            >
                                Cancel & Continue
                            </button>
                            <button
                                className="take-exam-btn-submit"
                                onClick={() => handleFinalSubmit(false, "Manual Student Submission")}
                                disabled={submitting}
                            >
                                {submitting ? "Submitting..." : "Yes, Submit Final Answer"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default TakeExamModal;
