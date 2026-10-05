# 🎓 Dharmsinh Desai University (DDU) - Lab Exam Management System

> **A Comprehensive Full-Stack Lab Examination & Remote Code Execution Platform**  
> Built with **Spring Boot 3.x (Java 21)** and **React 19 + Vite**, featuring isolated **Docker Micro-Containers & Native Host Fallback**, **Automated Test Case DSA Evaluation**, **Anti-Cheating Protection**, and **Monaco IDE**.

---

## 📊 Current Project Status: `READY & FUNCTIONAL`

| Component | Technology | Build / Health Status | Notes |
| :--- | :--- | :--- | :--- |
| **Backend Core** | Spring Boot 3.4.2 / Java 21 | `BUILD SUCCESS` (0 errors) | Spring Security, Data JPA, REST Controllers |
| **Frontend SPA** | React 19.2 / Vite 8.2 | `BUILD SUCCESS` (0 errors) | Tailored Dark-Mode UI, Monaco Editor |
| **Security & Auth** | Spring Security + JWT | `ACTIVE` | Method-level security (`@EnableMethodSecurity`) |
| **Code Execution** | Docker Sandboxed / MinGW Native | `OPERATIONAL` | Automated fallback if Docker daemon is offline |
| **Database Layer** | Spring Data JPA / PostgreSQL | `CONFIGURED` | Mapped tables for exams, attempts, questions & test cases |

---

## 🌟 Key Architecture & Capabilities

```mermaid
graph TD
    subgraph StudentPortal [Student Full-Screen IDE Workspace]
        Login[JWT Auth Login] --> Dash[Student Dashboard]
        Dash --> LiveExam[TakeExamModal - 100% Viewport]
        LiveExam --> AntiCheat[Anti-Cheat Tab Switching Guard]
        LiveExam --> IDE[Monaco IDE Canvas]
        IDE --> WebPreview[HTML5 Sandboxed iframe]
        IDE --> ExecEngine[Run & Evaluate Code]
    end

    subgraph BackendEngine [Spring Boot 3.x Backend & Sandbox]
        ExecEngine --> ExecController[CodeExecutionController]
        ExecController --> ExecService[CodeExecutionService]
        ExecService --> DockerOrNative{Docker Running?}
        DockerOrNative -- Yes --> DockerRunner[Isolated Micro-Container]
        DockerOrNative -- No --> NativeCompiler[Native GCC / Python / Java Fallback]
        ExecService --> EvalService[EvaluationService - Stdout Normalization]
    end

    subgraph ProfessorPortal [Professor Evaluation & Question Creator]
        ProfDash[Professor Dashboard] --> ExamBuilder[Manual & File Question Builder]
        ExamBuilder --> TestCaseGen[Master Solution Output Auto-Generator]
        ProfDash --> PaperInspect[StudentAnswerPaperModal]
        PaperInspect --> ReviewCode[Code, Pass Rate & Terminal Snapshots]
    end
```

---

## 🚀 Implemented Modules & Features

### 1. 💻 Embedded Monaco IDE & Multi-Language Execution
- **Integrated Languages & Starter Templates**:
  - ⚡ **C++ (GCC 13 / MinGW)**: Compilation via `g++ -O2 Solution.cpp -o solution && ./solution`.
  - ☕ **Java (OpenJDK 21)**: Compilation & execution via `javac Solution.java && java Solution`.
  - 🐍 **Python (3.11/3.12)**: Execution via `python3 -u solution.py`.
  - 🌐 **HTML5 / Web Labs**: Live Web preview with HTML, inline CSS `<style>`, and JS `<script>` support.
  - 🗄️ **SQL**: In-memory and relational query execution with formatted column output.
  - 🐧 **Linux Bash**: Shell scripting execution inside Alpine Linux environment.
- **Top Control Bar**:
  - **"▶ Run Code"** (`Ctrl + Enter`) with execution spinner, status badge, and duration tracking (`⏱ Xms`).
  - **"💾 Save Draft"** (`Ctrl + S`) to sync code state during exam without prematurely ending session.
  - Code formatter (`Shift + Alt + F`), reset starter template, and font size adjustment (`-` / `+`).
- **Terminal & Console Panel**:
  - Tabbed interface for **Console Terminal**, **Custom Input (`stdin`)**, and **Live Web Preview**.
  - Renders raw stdout, stderr error banners, and execution exit codes.

---

### 2. 🧪 DSA Input/Output Test Case Evaluation Engine
- **Database Entity Structure (`TestCase`)**:
  - Mapped via `@OneToMany` relationship on `ExamQuestion`.
  - Configurable attributes: `input` (stdin), `expectedOutput` (stdout), `isHidden` (hidden test cases for grading), and `weightage` (percentage/marks points).
- **Stdout Output Normalization (`EvaluationService`)**:
  - Ensures reliable cross-platform evaluation by removing `\r\n` CRLF line endings, collapsing whitespace sequences `\s+` to single spaces, trimming edge space, and comparing strings case-insensitively.
- **Professor Master Solution Output Generator**:
  - `POST /api/professor/questions/generate-outputs`: Executes professor reference solution code against supplied test case inputs to automatically generate and fill expected outputs.

---

### 3. 🛡️ Dual-Mode Execution Sandbox (Docker + Native Fallback)
- **Docker Micro-Containers**:
  - `--memory=128m`: Prevents memory exhaustion.
  - `--cpus=0.5`: Caps CPU utilization.
  - `--network=none`: Blocks outbound network egress.
  - 2-second per-testcase execution timeout with force process destruction (`process.destroyForcibly()`).
- **Native Host Fallback**:
  - Automatically detects Docker daemon unavailability (`npipe:////./pipe/dockerDesktopLinuxEngine`) and seamlessly falls back to local host compilers (`g++.exe`, `python`, `javac`/`java`) to prevent exam disruptions.

---

### 4. 📝 Anti-Cheating & Full-Screen Workspace
- **100% Viewport Exam Screen**:
  - Dark theme workspace (`fixed inset-0 z-50 w-screen h-screen bg-slate-900 overflow-hidden flex flex-col`).
  - Removed all irrelevant MCQ options from coding questions for a focused IDE layout.
- **Anti-Cheat Enforcement**:
  - Real-time tab-switching / window blur event tracking.
  - Max 2 warnings permitted; on 3rd violation, exam attempt is immediately auto-submitted and locked out.

---

### 5. 👨‍🏫 Professor Evaluation & Answer Sheet Inspector
- **Exam Builder**:
  - Create and manage exams, define question types (`CODING`, `PRACTICAL`, `MCQ`), duration, batch scope, and passing criteria.
- **Student Answer Sheet Inspector (`StudentAnswerPaperModal`)**:
  - Inspect student submissions per question, view executed test case pass ratios, terminal output snapshots, raw source code, and rendered web pages.

---

## 📡 REST API Summary

### Code Execution & Test Cases
| Method | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/exam/code/run` | `STUDENT`, `PROFESSOR` | Executes code against custom `stdin` input |
| `POST` | `/api/professor/questions/generate-outputs` | `PROFESSOR` | Runs master solution against test inputs to auto-fill outputs |
| `POST` | `/api/exam/submissions/save` | `STUDENT` | Saves draft response and code snapshot |

### Student & Exam Management
| Method | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticates user and returns JWT token |
| `POST` | `/api/student/exams/{id}/start` | `STUDENT` | Initializes exam session timer & anti-cheat session |
| `POST` | `/api/student/exams/{id}/submit` | `STUDENT` | Submits exam paper for automatic testcase grading |
| `GET` | `/api/student/dashboard/{id}` | `STUDENT` | Fetches active, upcoming, and past exams |
| `GET` | `/api/professor/{profId}/exams/{examId}/student/{studentId}/paper` | `PROFESSOR` | Fetches student submitted answer sheet and testcase stats |

---

## 🛠️ Setup & Local Execution

### Prerequisites
- **Java 21 JDK**
- **Node.js (v18+) & npm**
- **Docker Desktop** (Optional - system automatically falls back to MinGW / native host compilers if offline)
- **PostgreSQL / MySQL Database**

### Backend Setup
```bash
# In project root directory:
./mvnw.cmd clean compile
./mvnw.cmd spring-boot:run
```
*Backend server runs at `http://localhost:8080`.*

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
*Frontend application runs at `http://localhost:5173`.*

---

## 📌 Build & Verification Commands
```bash
# Verify backend compilation:
./mvnw.cmd test-compile

# Verify frontend production build:
cd frontend
npm run build
```
