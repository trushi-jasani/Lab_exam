package com.first.labexam.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "test_cases")
public class TestCase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    @JsonIgnore
    private ExamQuestion question;

    @Column(name = "input_data", columnDefinition = "TEXT")
    private String inputData;

    @Column(name = "input_text", columnDefinition = "TEXT")
    private String input; // Alias for inputData

    @Column(name = "expected_output", columnDefinition = "TEXT")
    private String expectedOutput;

    @Column(name = "is_hidden")
    private Boolean isHidden = false;

    @Column(name = "weightage")
    private Integer weightage = 1;

    public TestCase() {
    }

    public TestCase(String input, String expectedOutput, Boolean isHidden, Integer weightage) {
        this.inputData = input;
        this.input = input;
        this.expectedOutput = expectedOutput;
        this.isHidden = isHidden != null ? isHidden : false;
        this.weightage = weightage != null ? weightage : 1;
    }

    public TestCase(Long id, ExamQuestion question, String inputData, String input, String expectedOutput, Boolean isHidden, Integer weightage) {
        this.id = id;
        this.question = question;
        this.inputData = inputData;
        this.input = input != null ? input : inputData;
        this.expectedOutput = expectedOutput;
        this.isHidden = isHidden != null ? isHidden : false;
        this.weightage = weightage != null ? weightage : 1;
    }

    @PrePersist
    @PreUpdate
    public void syncInputs() {
        if (inputData == null && input != null) {
            inputData = input;
        }
        if (input == null && inputData != null) {
            input = inputData;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public ExamQuestion getQuestion() {
        return question;
    }

    public void setQuestion(ExamQuestion question) {
        this.question = question;
    }

    public String getInputData() {
        return inputData != null ? inputData : input;
    }

    public void setInputData(String inputData) {
        this.inputData = inputData;
        if (this.input == null) {
            this.input = inputData;
        }
    }

    public String getInput() {
        return input != null ? input : inputData;
    }

    public void setInput(String input) {
        this.input = input;
        if (this.inputData == null) {
            this.inputData = input;
        }
    }

    public String getExpectedOutput() {
        return expectedOutput;
    }

    public void setExpectedOutput(String expectedOutput) {
        this.expectedOutput = expectedOutput;
    }

    public Boolean getIsHidden() {
        return isHidden;
    }

    public void setIsHidden(Boolean isHidden) {
        this.isHidden = isHidden != null ? isHidden : false;
    }

    public Integer getWeightage() {
        return weightage;
    }

    public void setWeightage(Integer weightage) {
        this.weightage = weightage != null ? weightage : 1;
    }
}
