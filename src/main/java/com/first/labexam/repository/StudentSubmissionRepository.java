package com.first.labexam.repository;

import com.first.labexam.entity.StudentSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentSubmissionRepository extends JpaRepository<StudentSubmission, Long> {

    List<StudentSubmission> findByExamId(Long examId);

    List<StudentSubmission> findByExamIdAndStudentId(Long examId, Long studentId);

    Optional<StudentSubmission> findFirstByExamIdAndStudentIdAndQuestionIndex(Long examId, Long studentId, Integer questionIndex);

    Optional<StudentSubmission> findFirstByExamIdAndStudentIdAndQuestionId(Long examId, Long studentId, Long questionId);

    void deleteByExamIdAndStudentId(Long examId, Long studentId);
}
