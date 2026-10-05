import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./ManualExamBuilder.css";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import CreateQuestionModal from "../../components/CreateQuestionModal";
import { saveDraft, publishExam } from "../../services/examService";

function ManualExamBuilder() {

    const location = useLocation();
    const navigate = useNavigate();

    const examDetails = location.state || {};

    const [questions, setQuestions] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalQuestion, setModalQuestion] = useState(null);
    const [generatingId, setGeneratingId] = useState(null);
    const [genStatus, setGenStatus] = useState({});

    const addQuestion = () => {
        const newQuestion = {
            id: Date.now(),
            type: "CODING", // Force CODING default
            questionType: "CODING",
            question: "",
            marks: 10,
            options: [],
            correctAnswer: "",
            answer: "",
            language: "Java",
            referenceCode: "",
            testCases: [
                { id: Date.now() + 1, input: "5 10", expectedOutput: "15", weightage: 50, isHidden: false },
                { id: Date.now() + 2, input: "-3 8", expectedOutput: "5", weightage: 50, isHidden: true }
            ]
        };

        setQuestions(previous => [
            ...previous,
            newQuestion
        ]);
    };

    const handleSaveFromModal = (savedQuestion) => {
        setQuestions(prev => {
            const exists = prev.some(q => q.id === savedQuestion.id);
            if (exists) {
                return prev.map(q => q.id === savedQuestion.id ? savedQuestion : q);
            }
            return [...prev, savedQuestion];
        });
    };

    const updateQuestion = (id, field, value) => {
        setQuestions(previous =>
            previous.map(question =>
                question.id === id
                    ? {
                        ...question,
                        [field]: value
                    }
                    : question
            )
        );
    };

    const deleteQuestion = (id) => {
        setQuestions(previous =>
            previous.filter(question => question.id !== id)
        );
    };

    const handleAddTestCase = (questionId) => {
        setQuestions(prev => prev.map(q => {
            if (q.id !== questionId) return q;
            const currentTcs = q.testCases || [];
            const newTc = {
                id: Date.now() + Math.random(),
                input: "",
                expectedOutput: "",
                weightage: 10,
                isHidden: false
            };
            return { ...q, testCases: [...currentTcs, newTc] };
        }));
    };

    const handleRemoveTestCase = (questionId, tcId) => {
        setQuestions(prev => prev.map(q => {
            if (q.id !== questionId) return q;
            return {
                ...q,
                testCases: (q.testCases || []).filter(tc => tc.id !== tcId)
            };
        }));
    };

    const handleTestCaseFieldChange = (questionId, tcId, field, value) => {
        setQuestions(prev => prev.map(q => {
            if (q.id !== questionId) return q;
            return {
                ...q,
                testCases: (q.testCases || []).map(tc => {
                    if (tc.id === tcId) {
                        return { ...tc, [field]: value };
                    }
                    return tc;
                })
            };
        }));
    };

    const handleRunReferenceCode = async (question) => {
        const refCode = question.referenceCode || question.answer || "";
        if (!refCode.trim()) {
            alert("Please paste or write your Reference Solution code first.");
            return;
        }

        const tcs = question.testCases || [];
        if (tcs.length === 0) {
            alert("Please add at least one testcase input.");
            return;
        }

        setGeneratingId(question.id);
        setGenStatus(prev => ({ ...prev, [question.id]: { type: "info", text: "⏳ Executing master code against inputs..." } }));

        try {
            const inputs = tcs.map(tc => tc.input || "");
            const res = await fetch("http://localhost:8080/api/professor/questions/generate-outputs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    language: (question.language || "Java").toLowerCase(),
                    referenceCode: refCode,
                    inputs: inputs
                })
            });

            const data = await res.json();
            if (data.success && data.outputs) {
                const updatedTcs = tcs.map((tc, idx) => {
                    const out = data.outputs[idx];
                    return {
                        ...tc,
                        expectedOutput: out ? (out.expectedOutput || "") : tc.expectedOutput
                    };
                });
                updateQuestion(question.id, "testCases", updatedTcs);
                setGenStatus(prev => ({
                    ...prev,
                    [question.id]: { type: "success", text: `✅ Pre-filled ${data.outputs.length} test case expected outputs!` }
                }));
            } else {
                setGenStatus(prev => ({
                    ...prev,
                    [question.id]: { type: "error", text: `❌ ${data.message || "Failed to generate outputs."}` }
                }));
            }
        } catch (err) {
            console.error(err);
            setGenStatus(prev => ({
                ...prev,
                [question.id]: { type: "error", text: `❌ Network error: ${err.message}` }
            }));
        } finally {
            setGeneratingId(null);
        }
    };

    const handleGenerateEdgeCasesOffline = async (question) => {
        const qTitle = question.question || question.questionText || "";
        if (!qTitle.trim()) {
            alert("Please enter a question description/title first.");
            return;
        }

        setGeneratingId(question.id);
        setGenStatus(prev => ({ ...prev, [question.id]: { type: "info", text: "🤖 Generating local AI test cases..." } }));

        try {
            const res = await fetch("http://localhost:8080/api/professor/questions/generate-testcases-offline", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: qTitle,
                    description: qTitle,
                    language: question.language || "Java"
                })
            });

            const data = await res.json();
            if (data.success && data.testCases && data.testCases.length > 0) {
                const aiTestCases = data.testCases.map((tc, idx) => ({
                    id: Date.now() + idx + Math.random(),
                    input: tc.input || "",
                    expectedOutput: tc.expectedOutput || "",
                    weightage: tc.weightage || 20,
                    isHidden: tc.isHidden !== undefined ? tc.isHidden : idx >= 2
                }));
                updateQuestion(question.id, "testCases", aiTestCases);
                setGenStatus(prev => ({
                    ...prev,
                    [question.id]: { type: "success", text: `🤖 ${data.message || "Generated 5 edge cases!"} (Engine: ${data.source || "Ollama"})` }
                }));
            } else {
                setGenStatus(prev => ({
                    ...prev,
                    [question.id]: { type: "error", text: `❌ ${data.message || "Failed to generate test cases."}` }
                }));
            }
        } catch (err) {
            console.error(err);
            setGenStatus(prev => ({
                ...prev,
                [question.id]: { type: "error", text: `❌ AI generation error: ${err.message}` }
            }));
        } finally {
            setGeneratingId(null);
        }
    };

    const getTotalMarks = () => {
        return questions.reduce(
            (total, question) => total + Number(question.marks || 0),
            0
        );
    };

    // Create the payload object that will be sent to Spring Boot
    const createExamData = () => {
        const storedUser = localStorage.getItem("user");
        const user = storedUser ? JSON.parse(storedUser) : {};
        const professorId = user.id || user.userId || Number(localStorage.getItem("userId"));

        if (!professorId) {
            throw new Error("Professor ID is missing. Please log in again.");
        }

        const totalExamMarks = Number(examDetails.totalMarks) || getTotalMarks() || 100;
        const examDateVal = examDetails.examDate || new Date().toISOString().split("T")[0];

        let timeVal = examDetails.startTime || "10:00:00";
        if (timeVal.length === 5) {
            timeVal = `${timeVal}:00`;
        }

        return {
            professorId: Number(professorId),
            title: examDetails.title || `${examDetails.subject || "Lab"} Exam - ${examDetails.batch || "E1"}`,
            subject: examDetails.subject || "General",
            batch: examDetails.batch || "E1",
            semester: examDetails.semester ? Number(examDetails.semester) : 1,
            examDate: examDateVal,
            startTime: timeVal,
            durationMinutes: examDetails.duration ? Number(examDetails.duration) : 60,
            totalMarks: totalExamMarks,
            creationMode: "MANUAL",
            questions: questions.map((question) => {
                let qType = (question.type || question.questionType || "CODING").toUpperCase();
                if (qType !== "CODING") qType = "CODING"; // Force all newly created questions to CODING

                const tcs = question.testCases || [];
                return {
                    questionText: question.question || question.questionText || "Practical Coding Problem",
                    type: qType,
                    questionType: qType,
                    marks: Number(question.marks) || 10,
                    correctAnswer: question.correctAnswer || "CODING_PASSED",
                    language: question.language || "Java",
                    options: [], // MCQ options explicitly removed
                    testCases: tcs.map(tc => ({
                        input: tc.input || "",
                        expectedOutput: tc.expectedOutput || "",
                        weightage: Number(tc.weightage) || 0,
                        isHidden: Boolean(tc.isHidden)
                    }))
                };
            })
        };
    };

    const handleSave = async () => {
        try {
            const examData = createExamData();
            console.log("EXAM DATA:", examData);
            const savedExam = await saveDraft(examData);
            console.log("SAVED EXAM:", savedExam);
            alert("Draft saved successfully!");
        } catch (error) {
            console.error("SAVE ERROR:", error);
            alert("Failed to save draft: " + error.message);
        }
    };

    const handlePublish = async () => {
        if (questions.length === 0) {
            alert("Please add at least one question.");
            return;
        }

        const emptyQuestion = questions.some(question => !question.question || !question.question.trim());
        if (emptyQuestion) {
            alert("Please complete all question descriptions.");
            return;
        }

        try {
            const examData = createExamData();
            console.log("Creating exam:", examData);
            const savedExam = await saveDraft(examData);

            if (!savedExam.id) {
                throw new Error("Exam was created but no exam ID was returned.");
            }

            const publishedExam = await publishExam(savedExam.id);
            console.log("Exam published:", publishedExam);
            alert("Exam published successfully!");
            navigate("/professor/dashboard");
        } catch (error) {
            console.error("Publish exam error:", error);
            alert(error.message || "Failed to publish exam.");
        }
    };

    return (
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#f1f5f9" }}>
            <Navbar />
            <div style={{ display: "flex", flex: 1 }}>
                <Sidebar role="PROFESSOR" />
                <main className="dashboard-content" style={{ flex: 1 }}>
                    <div className="manual-exam-container">

                        {/* HEADER */}
                        <div className="manual-header">
                            <button
                                className="back-button"
                                onClick={() => navigate("/professor/create-exam", { state: examDetails })}
                            >
                                ← Back
                            </button>

                            <div>
                                <h1>Configure Exam Questions</h1>
                                <p>Define DSA and practical coding questions with input/output test cases.</p>
                            </div>
                        </div>

                        {/* EXAM SUMMARY */}
                        <div className="manual-summary">
                            <div>
                                <span>Subject</span>
                                <strong>{examDetails.subject || "Not selected"}</strong>
                            </div>
                            <div>
                                <span>Batch</span>
                                <strong>{examDetails.batch || "Not selected"}</strong>
                            </div>
                            <div>
                                <span>Semester</span>
                                <strong>{examDetails.semester || "Not selected"}</strong>
                            </div>
                            <div>
                                <span>Questions</span>
                                <strong>{questions.length}</strong>
                            </div>
                            <div>
                                <span>Total Marks</span>
                                <strong>{getTotalMarks()}</strong>
                            </div>
                        </div>

                        {/* QUESTIONS */}
                        <div className="questions-section">
                            <div className="questions-header">
                                <div>
                                    <h2>Questions & Test Cases</h2>
                                    <p>Configure practical coding problems, master solution code, and stdin/stdout test cases.</p>
                                </div>

                                <div style={{ display: "flex", gap: "0.5rem" }}>
                                    <button
                                        className="add-question-button"
                                        onClick={addQuestion}
                                    >
                                        + Add Inline Coding Question
                                    </button>

                                    <button
                                        className="add-question-button"
                                        style={{ background: "#6366f1" }}
                                        onClick={() => {
                                            setModalQuestion(null);
                                            setIsModalOpen(true);
                                        }}
                                    >
                                        ⚡ Open Test Case Builder Modal
                                    </button>
                                </div>
                            </div>

                            {questions.length === 0 && (
                                <div className="empty-questions">
                                    <h3>No coding questions added</h3>
                                    <p>Click "+ Add Inline Coding Question" or "Open Test Case Builder Modal" to configure your exam.</p>
                                    <button onClick={addQuestion}>
                                        + Add First Question
                                    </button>
                                </div>
                            )}

                            {questions.map((question, index) => (
                                <div className="question-card" key={question.id}>
                                    <div className="question-card-header">
                                        <h3>Question {index + 1} (Coding & Test Cases)</h3>
                                        <button
                                            className="delete-question"
                                            onClick={() => deleteQuestion(question.id)}
                                        >
                                            Delete
                                        </button>
                                    </div>

                                    {/* TYPE & MARKS */}
                                    <div className="question-row">
                                        <div>
                                            <label>Question Type</label>
                                            <select
                                                value="CODING"
                                                disabled
                                                style={{ opacity: 0.9, fontWeight: "600", color: "#6366f1" }}
                                            >
                                                <option value="CODING">
                                                    CODING (Practical IDE & Test Case Runner)
                                                </option>
                                            </select>
                                            <span style={{ fontSize: "0.75rem", color: "#64748b" }}>MCQ options removed. Defaulted to CODING.</span>
                                        </div>

                                        <div>
                                            <label>Marks</label>
                                            <input
                                                type="number"
                                                min="1"
                                                value={question.marks}
                                                onChange={(e) => updateQuestion(question.id, "marks", e.target.value)}
                                            />
                                        </div>

                                        <div>
                                            <label>Language</label>
                                            <select
                                                value={question.language || "Java"}
                                                onChange={(e) => updateQuestion(question.id, "language", e.target.value)}
                                            >
                                                <option value="Java">Java</option>
                                                <option value="CPP">C++</option>
                                                <option value="Python">Python</option>
                                                <option value="HTML">HTML/CSS/JS</option>
                                                <option value="SQL">SQL</option>
                                                <option value="Bash">Bash</option>
                                            </select>
                                        </div>
                                    </div>

                                    {/* QUESTION DESCRIPTION */}
                                    <div className="question-field">
                                        <label>Question Description / Problem Statement</label>
                                        <textarea
                                            rows="3"
                                            value={question.question || question.questionText || ""}
                                            onChange={(e) => updateQuestion(question.id, "question", e.target.value)}
                                            placeholder="Write problem statement here..."
                                        />
                                    </div>

                                    {/* MASTER SOLUTION CODE BLOCK */}
                                    <div className="question-field" style={{ background: "#0f172a", padding: "1rem", borderRadius: "8px", border: "1px solid #334155" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                                            <label style={{ color: "#38bdf8", fontWeight: "700" }}>Upload / Paste Reference Solution</label>
                                            <button
                                                type="button"
                                                onClick={() => handleRunReferenceCode(question)}
                                                disabled={generatingId === question.id}
                                                style={{
                                                    background: "#10b981",
                                                    color: "#fff",
                                                    border: "none",
                                                    padding: "0.4rem 0.8rem",
                                                    borderRadius: "6px",
                                                    fontWeight: "600",
                                                    cursor: "pointer"
                                                }}
                                            >
                                                {generatingId === question.id ? "⏳ Running..." : "▶ Run Reference Code on Inputs"}
                                            </button>
                                        </div>
                                        <textarea
                                            rows="4"
                                            style={{ fontFamily: "monospace", background: "#020617", color: "#38bdf8", border: "1px solid #334155" }}
                                            value={question.referenceCode || question.answer || ""}
                                            onChange={(e) => {
                                                updateQuestion(question.id, "referenceCode", e.target.value);
                                                updateQuestion(question.id, "answer", e.target.value);
                                            }}
                                            placeholder="Paste master reference code solution here..."
                                        />
                                        {genStatus[question.id] && (
                                            <div style={{ marginTop: "0.5rem", fontSize: "0.85rem", fontWeight: "600", color: genStatus[question.id].type === "success" ? "#34d399" : "#fb7185" }}>
                                                {genStatus[question.id].text}
                                            </div>
                                        )}
                                    </div>

                                    {/* DYNAMIC TEST CASES TABLE */}
                                    <div className="question-field" style={{ background: "#0f172a", padding: "1rem", borderRadius: "8px", border: "1px solid #334155" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                                            <label style={{ color: "#818cf8", fontWeight: "700" }}>Test Cases Configuration</label>
                                            <div style={{ display: "flex", gap: "0.5rem" }}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleGenerateEdgeCasesOffline(question)}
                                                    disabled={generatingId === question.id}
                                                    style={{ background: "#8b5cf6", color: "#fff", border: "none", padding: "0.3rem 0.6rem", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem", fontWeight: "600" }}
                                                >
                                                    {generatingId === question.id ? "🤖 Generating..." : "🤖 Generate Edge Cases (Local AI)"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleAddTestCase(question.id)}
                                                    style={{ background: "#334155", color: "#fff", border: "1px solid #475569", padding: "0.3rem 0.6rem", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem" }}
                                                >
                                                    + Add Test Case
                                                </button>
                                            </div>
                                        </div>

                                        <table style={{ width: "100%", borderCollapse: "collapse", color: "#f8fafc", fontSize: "0.85rem" }}>
                                            <thead>
                                                <tr style={{ background: "#1e293b", textAlign: "left" }}>
                                                    <th style={{ padding: "0.5rem" }}>#</th>
                                                    <th style={{ padding: "0.5rem" }}>Input (stdin)</th>
                                                    <th style={{ padding: "0.5rem" }}>Expected Output (stdout)</th>
                                                    <th style={{ padding: "0.5rem" }}>Points %</th>
                                                    <th style={{ padding: "0.5rem" }}>Is Hidden</th>
                                                    <th style={{ padding: "0.5rem" }}>Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {(question.testCases || []).map((tc, tcIdx) => (
                                                    <tr key={tc.id || tcIdx} style={{ borderBottom: "1px solid #1e293b" }}>
                                                        <td style={{ padding: "0.5rem", fontWeight: "700" }}>{tcIdx + 1}</td>
                                                        <td style={{ padding: "0.5rem" }}>
                                                            <textarea
                                                                rows="2"
                                                                style={{ width: "100%", background: "#1e293b", color: "#fff", border: "1px solid #334155", fontFamily: "monospace", borderRadius: "4px" }}
                                                                value={tc.input || ""}
                                                                onChange={(e) => handleTestCaseFieldChange(question.id, tc.id, "input", e.target.value)}
                                                            />
                                                        </td>
                                                        <td style={{ padding: "0.5rem" }}>
                                                            <textarea
                                                                rows="2"
                                                                style={{ width: "100%", background: "#1e293b", color: "#4ade80", border: "1px solid #334155", fontFamily: "monospace", borderRadius: "4px" }}
                                                                value={tc.expectedOutput || ""}
                                                                onChange={(e) => handleTestCaseFieldChange(question.id, tc.id, "expectedOutput", e.target.value)}
                                                            />
                                                        </td>
                                                        <td style={{ padding: "0.5rem" }}>
                                                            <input
                                                                type="number"
                                                                style={{ width: "60px", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "4px", padding: "0.3rem" }}
                                                                value={tc.weightage !== undefined ? tc.weightage : 50}
                                                                onChange={(e) => handleTestCaseFieldChange(question.id, tc.id, "weightage", e.target.value)}
                                                            />
                                                        </td>
                                                        <td style={{ padding: "0.5rem", textAlign: "center" }}>
                                                            <input
                                                                type="checkbox"
                                                                checked={Boolean(tc.isHidden)}
                                                                onChange={(e) => handleTestCaseFieldChange(question.id, tc.id, "isHidden", e.target.checked)}
                                                            />
                                                        </td>
                                                        <td style={{ padding: "0.5rem" }}>
                                                            <button
                                                                type="button"
                                                                style={{ background: "transparent", border: "none", cursor: "pointer" }}
                                                                onClick={() => handleRemoveTestCase(question.id, tc.id)}
                                                            >
                                                                🗑️
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* FOOTER */}
                        <div className="manual-actions">
                            <button
                                className="save-draft"
                                onClick={handleSave}
                            >
                                Save Draft
                            </button>

                            <button
                                className="publish-button"
                                onClick={handlePublish}
                            >
                                Review & Publish
                            </button>
                        </div>

                    </div>
                </main>
            </div>

            {/* CREATE QUESTION MODAL */}
            <CreateQuestionModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveFromModal}
                initialQuestion={modalQuestion}
            />
        </div>
    );
}

export default ManualExamBuilder;