package com.first.labexam.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "questions")
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "question_type", nullable = false)
    private String questionType; // 'CODING', 'SQL', 'MCQ'

    @Column(name = "allowed_languages")
    private String allowedLanguages; // CSV string e.g. "cpp,c,python,java,postgres"

    @Column(nullable = false)
    private Integer points;

    public Question() {
    }

    public Question(Long id, Exam exam, String title, String description, String questionType, String allowedLanguages, Integer points) {
        this.id = id;
        this.exam = exam;
        this.title = title;
        this.description = description;
        this.questionType = questionType;
        this.allowedLanguages = allowedLanguages;
        this.points = points;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Exam getExam() {
        return exam;
    }

    public void setExam(Exam exam) {
        this.exam = exam;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getQuestionType() {
        return questionType;
    }

    public void setQuestionType(String questionType) {
        this.questionType = questionType;
    }

    public String getAllowedLanguages() {
        return allowedLanguages;
    }

    public void setAllowedLanguages(String allowedLanguages) {
        this.allowedLanguages = allowedLanguages;
    }

    public Integer getPoints() {
        return points;
    }

    public void setPoints(Integer points) {
        this.points = points;
    }
}
