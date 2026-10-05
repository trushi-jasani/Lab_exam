package com.first.labexam.repository;

import com.first.labexam.entity.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    /**
     * Custom query to fetch a submission by studentId and questionId.
     */
    @Query("SELECT s FROM Submission s WHERE s.student.id = :studentId AND s.question.id = :questionId")
    Optional<Submission> findByStudentIdAndQuestionId(@Param("studentId") Long studentId, @Param("questionId") Long questionId);

    List<Submission> findByExamIdAndStudentId(Long examId, Long studentId);

    List<Submission> findByExamId(Long examId);

    List<Submission> findByStudentId(Long studentId);
}
