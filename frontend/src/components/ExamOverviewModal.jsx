import React from "react";
import "./ExamOverviewModal.css";

function ExamOverviewModal({
    exam,
    onClose,
    onStartExam,
    isStudent = false,
    isExamActive = false,
}) {
    if (!exam) return null;

    const formatExamDate = (dateStr) => {
        if (!dateStr) return "Not Scheduled";
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString("en-US", {
                weekday: "short",
                year: "numeric",
                month: "short",
                day: "numeric",
            });
        } catch {
            return dateStr;
        }
    };

    const formatExamTime = (timeStr) => {
        if (!timeStr) return "TBD";
        return timeStr.substring(0, 5);
    };

    const questions = exam.questions || [];
    const questionCount = exam.questionCount || questions.length;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content exam-overview-modal" onClick={(e) => e.stopPropagation()}>
                {/* MODAL HEADER */}
                <div className="modal-header">
                    <div>
                        <h2>{exam.title}</h2>
                        <span className="modal-subtitle">
                            {exam.subject} • Batch: <strong>{exam.batch || "All"}</strong> • Semester: <strong>{exam.semester || 1}</strong>
                        </span>
                    </div>
                    <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">×</button>
                </div>

                {/* MODAL BODY */}
                <div className="modal-body">
                    {/* DETAILS GRID */}
                    <div className="details-grid">
                        <div className="detail-item">
                            <span className="detail-label">Subject</span>
                            <span className="detail-value">{exam.subject}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">Target Batch</span>
                            <span className="detail-value">{exam.batch || "All Batches"}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">Exam Date</span>
                            <span className="detail-value">{formatExamDate(exam.examDate)}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">Start Time</span>
                            <span className="detail-value">{formatExamTime(exam.startTime)}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">Duration</span>
                            <span className="detail-value">{exam.durationMinutes} Minutes</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">Total Marks</span>
                            <span className="detail-value highlight">{exam.totalMarks} Marks</span>
                        </div>
                        {exam.professorName && (
                            <div className="detail-item">
                                <span className="detail-label">Faculty / Professor</span>
                                <span className="detail-value">{exam.professorName}</span>
                            </div>
                        )}
                        <div className="detail-item">
                            <span className="detail-label">Status</span>
                            <span className={`status-tag status-${(exam.status || "published").toLowerCase()}`}>
                                {exam.status || "PUBLISHED"}
                            </span>
                        </div>
                    </div>

                    {/* QUESTIONS OVERVIEW SECTION */}
                    {questions.length > 0 && (
                        <div className="modal-questions-section">
                            <h3>
                                📋 Exam Structure & Questions ({questions.length} Questions)
                            </h3>

                            <div className="overview-questions-list">
                                {questions.map((q, idx) => {
                                    const rawType = (q.type || q.questionType || "").toUpperCase();
                                    const isCoding = rawType === "CODING" || rawType === "PRACTICAL";
                                    const isShort = rawType === "SHORT" || rawType === "DESCRIPTIVE";
                                    const isMCQ = rawType === "MCQ" || (!isCoding && !isShort && q.options && q.options.length > 0);

                                    return (
                                        <div className="modal-question-item" key={idx}>
                                            <div className="overview-q-header">
                                                <span className="overview-q-num">Q{idx + 1}</span>
                                                <h4 className="overview-q-text">{q.questionText}</h4>
                                                <span className="overview-q-marks">{q.marks || 1} Marks</span>
                                            </div>

                                            {/* QUESTION TYPE BADGES */}
                                            <div className="overview-type-row">
                                                {isCoding ? (
                                                    <span className="q-type-badge type-coding">
                                                        💻 Practical Coding Question
                                                    </span>
                                                ) : isShort ? (
                                                    <span className="q-type-badge type-short">
                                                        📝 Short / Written Answer
                                                    </span>
                                                ) : (
                                                    <span className="q-type-badge type-mcq">
                                                        🔘 Multiple Choice (MCQ)
                                                    </span>
                                                )}
                                            </div>

                                            {/* DYNAMIC CONTENT: CODING VS MCQ VS SHORT */}
                                            {isCoding ? (
                                                <div className="overview-coding-block">
                                                    <div className="overview-code-bar">
                                                        <span>Live Monaco Editor Sandbox Assigned</span>
                                                        <span>Full stdout / stderr Evaluation</span>
                                                    </div>
                                                    {q.correctAnswer && (
                                                        <pre className="overview-code-preview">
                                                            {q.correctAnswer}
                                                        </pre>
                                                    )}
                                                </div>
                                            ) : isShort ? (
                                                <div className="overview-short-block">
                                                    <span className="short-hint">Student will provide a written explanation in response box.</span>
                                                </div>
                                            ) : (
                                                /* MCQ OPTIONS */
                                                q.options && q.options.length > 0 && (
                                                    <ul className="q-options-list">
                                                        {q.options.map((opt, oIdx) => (
                                                            <li
                                                                key={oIdx}
                                                                className={`overview-opt-item ${opt.correct && !isStudent ? "correct-opt" : ""}`}
                                                            >
                                                                <span className="opt-key">{opt.label || String.fromCharCode(65 + oIdx)}</span>
                                                                <span className="opt-val">{opt.text}</span>
                                                                {opt.correct && !isStudent && (
                                                                    <span className="correct-check">✓ Correct Option</span>
                                                                )}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* MODAL FOOTER */}
                <div className="modal-footer">
                    {isStudent && isExamActive && onStartExam && (
                        <button
                            className="action-btn-primary btn-start-live"
                            onClick={() => onStartExam(exam.id)}
                        >
                            Start Live Exam Now →
                        </button>
                    )}
                    <button className="action-btn-secondary" onClick={onClose}>
                        Close Window
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ExamOverviewModal;
