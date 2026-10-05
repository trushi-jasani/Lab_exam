-- LAN-Based Exam Portal PostgreSQL DDL Schema

DROP TABLE IF EXISTS submissions CASCADE;
DROP TABLE IF EXISTS test_cases CASCADE;
DROP TABLE IF EXISTS questions CASCADE;
DROP TABLE IF EXISTS exams CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users Table
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    roll_number VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('STUDENT', 'PROFESSOR'))
);

-- 2. Exams Table
CREATE TABLE exams (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    duration_minutes INT NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE,
    end_time TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE
);

-- 3. Questions Table
CREATE TABLE questions (
    id BIGSERIAL PRIMARY KEY,
    exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    question_type VARCHAR(50) NOT NULL CHECK (question_type IN ('CODING', 'SQL', 'MCQ')),
    allowed_languages VARCHAR(255), -- CSV string e.g. "cpp,c,python,java,postgres"
    points INT NOT NULL DEFAULT 10
);

-- 4. Test Cases Table
CREATE TABLE test_cases (
    id BIGSERIAL PRIMARY KEY,
    question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    input_data TEXT,
    expected_output TEXT,
    is_hidden BOOLEAN DEFAULT FALSE
);

-- 5. Submissions Table (Evaluated Scores & Status)
CREATE TABLE submissions (
    id BIGSERIAL PRIMARY KEY,
    exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    submitted_code TEXT,
    language VARCHAR(50),
    score DOUBLE PRECISION DEFAULT 0.0,
    status VARCHAR(50) NOT NULL CHECK (status IN ('PASSED', 'FAILED', 'COMPILATION_ERROR', 'TIME_LIMIT_EXCEEDED', 'PENDING')),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_student_question UNIQUE (student_id, question_id)
);

-- 6. Student Submissions Table (Draft & Session Tracking)
CREATE TABLE IF NOT EXISTS student_submissions (
    id BIGSERIAL PRIMARY KEY,
    exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id BIGINT REFERENCES questions(id) ON DELETE CASCADE,
    question_index INT,
    language VARCHAR(50),
    code TEXT,
    terminal_output TEXT,
    status VARCHAR(50) DEFAULT 'SAVED',
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for high-concurrency LAN performance & deadlock prevention
CREATE INDEX idx_questions_exam_id ON questions(exam_id);
CREATE INDEX idx_test_cases_question_id ON test_cases(question_id);
CREATE INDEX idx_submissions_exam_student ON submissions(exam_id, student_id);
CREATE INDEX idx_submissions_student_question ON submissions(student_id, question_id);
CREATE INDEX idx_student_sub_exam_student ON student_submissions(exam_id, student_id);
CREATE INDEX idx_student_sub_student_question ON student_submissions(student_id, question_id);
