import React, { useState } from "react";
import "./CreateQuestionModal.css";

function CreateQuestionModal({ isOpen, onClose, onSave, initialQuestion }) {
  const [questionText, setQuestionText] = useState(initialQuestion?.questionText || initialQuestion?.question || "");
  const [questionType, setQuestionType] = useState("CODING"); // Forced default to CODING
  const [marks, setMarks] = useState(initialQuestion?.marks || 10);
  const [language, setLanguage] = useState(initialQuestion?.language || "Java");
  const [referenceCode, setReferenceCode] = useState(initialQuestion?.referenceCode || initialQuestion?.answer || "");
  
  const [testCases, setTestCases] = useState(
    initialQuestion?.testCases && initialQuestion.testCases.length > 0
      ? initialQuestion.testCases.map(tc => ({
          id: tc.id || Date.now() + Math.random(),
          input: tc.input || "",
          expectedOutput: tc.expectedOutput || "",
          weightage: tc.weightage !== undefined ? tc.weightage : 20,
          isHidden: tc.isHidden !== undefined ? tc.isHidden : false,
        }))
      : [
          { id: 1, input: "5 10", expectedOutput: "15", weightage: 50, isHidden: false },
          { id: 2, input: "-3 8", expectedOutput: "5", weightage: 50, isHidden: true }
        ]
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState(null);

  if (!isOpen) return null;

  const handleGenerateEdgeCasesOffline = async () => {
    if (!questionText.trim()) {
      alert("Please enter a Question Title or Description first so the Local AI can generate relevant edge cases.");
      return;
    }

    setIsAiGenerating(true);
    setGenMessage(null);

    try {
      const response = await fetch("http://localhost:8080/api/professor/questions/generate-testcases-offline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: questionText,
          description: questionText,
          language: language
        })
      });

      const data = await response.json();

      if (data.success && data.testCases && data.testCases.length > 0) {
        const aiTestCases = data.testCases.map((tc, idx) => ({
          id: Date.now() + idx + Math.random(),
          input: tc.input || "",
          expectedOutput: tc.expectedOutput || "",
          weightage: tc.weightage || 20,
          isHidden: tc.isHidden !== undefined ? tc.isHidden : idx >= 2
        }));

        setTestCases(aiTestCases);
        setGenMessage({
          type: "success",
          text: `🤖 ${data.message || "Local AI generated 5 edge test cases!"} (Engine: ${data.source || "Ollama"})`
        });
      } else {
        setGenMessage({ type: "error", text: `❌ ${data.message || "Failed to generate AI test cases."}` });
      }
    } catch (err) {
      console.error("AI testcase error:", err);
      setGenMessage({ type: "error", text: `❌ AI Generation error: ${err.message}` });
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleAddTestCase = () => {
    const newTc = {
      id: Date.now() + Math.random(),
      input: "",
      expectedOutput: "",
      weightage: 10,
      isHidden: false
    };
    setTestCases([...testCases, newTc]);
  };

  const handleRemoveTestCase = (id) => {
    if (testCases.length <= 1) {
      alert("At least one test case is required.");
      return;
    }
    setTestCases(testCases.filter(tc => tc.id !== id));
  };

  const handleTestCaseChange = (id, field, value) => {
    setTestCases(testCases.map(tc => {
      if (tc.id === id) {
        return { ...tc, [field]: value };
      }
      return tc;
    }));
  };

  const handleGenerateOutputs = async () => {
    if (!referenceCode.trim()) {
      alert("Please enter or paste your Master Reference Solution code first.");
      return;
    }

    const inputs = testCases.map(tc => tc.input || "");
    if (inputs.length === 0) {
      alert("Please add at least one test case input.");
      return;
    }

    setIsGenerating(true);
    setGenMessage(null);

    try {
      const response = await fetch("http://localhost:8080/api/professor/questions/generate-outputs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: language.toLowerCase(),
          referenceCode: referenceCode,
          inputs: inputs
        })
      });

      const data = await response.json();

      if (data.success && data.outputs) {
        const updatedTestCases = testCases.map((tc, index) => {
          const gen = data.outputs[index];
          return {
            ...tc,
            expectedOutput: gen ? (gen.expectedOutput || "") : tc.expectedOutput
          };
        });
        setTestCases(updatedTestCases);
        setGenMessage({ type: "success", text: `✅ Successfully pre-filled ${data.outputs.length} test case expected outputs from master code!` });
      } else {
        setGenMessage({ type: "error", text: `❌ ${data.message || "Failed to auto-generate outputs."}` });
      }
    } catch (err) {
      console.error("Generate outputs error:", err);
      setGenMessage({ type: "error", text: `❌ Network or server error: ${err.message}` });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!questionText.trim()) {
      alert("Question title/description is required.");
      return;
    }

    const formattedQuestion = {
      id: initialQuestion?.id || Date.now(),
      questionText: questionText,
      question: questionText,
      type: "CODING", // Force questionType = CODING
      questionType: "CODING",
      marks: Number(marks) || 10,
      language: language,
      referenceCode: referenceCode,
      answer: referenceCode,
      options: [], // Explicitly no MCQ options
      testCases: testCases.map(tc => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        weightage: Number(tc.weightage) || 0,
        isHidden: Boolean(tc.isHidden)
      }))
    };

    onSave(formattedQuestion);
    onClose();
  };

  return (
    <div className="create-q-modal-overlay">
      <div className="create-q-modal-container">
        
        {/* HEADER */}
        <div className="create-q-modal-header">
          <div className="header-title-badge">
            <span className="q-badge">DSA Practical</span>
            <h2>{initialQuestion ? "Edit Coding Question" : "Create Coding Question"}</h2>
          </div>
          <button className="close-modal-btn" onClick={onClose}>&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="create-q-form">
          {/* GENERAL INFO ROW */}
          <div className="form-row two-col">
            <div className="form-group">
              <label>Question Type</label>
              <select 
                value={questionType} 
                disabled 
                className="select-disabled"
              >
                <option value="CODING">💻 CODING (Practical DSA & Code Execution)</option>
              </select>
              <span className="field-hint">MCQ options removed. All new questions default to CODING.</span>
            </div>

            <div className="form-group">
              <label>Target Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="Java">Java (OpenJDK 21)</option>
                <option value="CPP">C++ (GCC 13)</option>
                <option value="Python">Python 3</option>
                <option value="HTML">Web HTML5 / CSS / JS</option>
                <option value="SQL">SQL Database Query</option>
                <option value="Bash">Linux Bash Shell</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Question Title & Problem Statement</label>
            <textarea
              rows="3"
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="e.g. Write a Java program that reads two space-separated integers from stdin and prints their sum."
            />
          </div>

          <div className="form-row two-col">
            <div className="form-group">
              <label>Total Question Marks</label>
              <input
                type="number"
                min="1"
                required
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
              />
            </div>
          </div>

          {/* MASTER REFERENCE SOLUTION BLOCK */}
          <div className="master-solution-section">
            <div className="section-header-bar">
              <div>
                <h3>Paste / Upload Reference Solution</h3>
                <p>Master solution used for automated output generation</p>
              </div>
              <button
                type="button"
                className="btn-run-reference"
                onClick={handleGenerateOutputs}
                disabled={isGenerating}
              >
                {isGenerating ? "⏳ Executing Master Code..." : "▶ Run Reference Code on Inputs"}
              </button>
            </div>

            <textarea
              rows="5"
              className="code-editor-textarea"
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              placeholder={`// Write or paste master reference solution in ${language}...\nimport java.util.Scanner;\n\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int a = sc.nextInt();\n        int b = sc.nextInt();\n        System.out.println(a + b);\n    }\n}`}
            />

            {genMessage && (
              <div className={`gen-status-banner ${genMessage.type}`}>
                {genMessage.text}
              </div>
            )}
          </div>

          {/* DYNAMIC TEST CASES TABLE */}
          <div className="test-cases-section">
            <div className="section-header-bar">
              <div>
                <h3>Configured Test Cases</h3>
                <p>Define inputs (stdin), expected outputs (stdout), and weightage points</p>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="btn-ai-tc"
                  onClick={handleGenerateEdgeCasesOffline}
                  disabled={isAiGenerating}
                >
                  {isAiGenerating ? "🤖 Generating Edge Cases..." : "🤖 Generate Edge Cases (Local AI)"}
                </button>
                <button type="button" className="btn-add-tc" onClick={handleAddTestCase}>
                  + Add Test Case
                </button>
              </div>
            </div>

            <div className="tc-table-wrapper">
              <table className="tc-table">
                <thead>
                  <tr>
                    <th style={{ width: "6%" }}>#</th>
                    <th style={{ width: "32%" }}>Input (stdin)</th>
                    <th style={{ width: "34%" }}>Expected Output (stdout)</th>
                    <th style={{ width: "14%" }}>Points %</th>
                    <th style={{ width: "10%" }}>Is Hidden</th>
                    <th style={{ width: "4%" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {testCases.map((tc, idx) => (
                    <tr key={tc.id}>
                      <td className="tc-idx">{idx + 1}</td>
                      <td>
                        <textarea
                          rows="2"
                          className="table-input"
                          value={tc.input}
                          onChange={(e) => handleTestCaseChange(tc.id, "input", e.target.value)}
                          placeholder="stdin input..."
                        />
                      </td>
                      <td>
                        <textarea
                          rows="2"
                          className="table-input expected-stdout"
                          value={tc.expectedOutput}
                          onChange={(e) => handleTestCaseChange(tc.id, "expectedOutput", e.target.value)}
                          placeholder="expected stdout output..."
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className="table-input-num"
                          value={tc.weightage}
                          onChange={(e) => handleTestCaseChange(tc.id, "weightage", e.target.value)}
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="tc-checkbox"
                          checked={tc.isHidden}
                          onChange={(e) => handleTestCaseChange(tc.id, "isHidden", e.target.checked)}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-delete-tc"
                          onClick={() => handleRemoveTestCase(tc.id)}
                          title="Remove Test Case"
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

          {/* MODAL FOOTER */}
          <div className="create-q-modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-save-question">
              ✓ Save Question
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateQuestionModal;
