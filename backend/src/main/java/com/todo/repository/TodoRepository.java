package com.todo.repository;

import com.todo.entity.Priority;
import com.todo.entity.Todo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TodoRepository extends JpaRepository<Todo, Long> {

    List<Todo> findByCompletedOrderByCreatedAtDesc(boolean completed);

    List<Todo> findByPriorityOrderByCreatedAtDesc(Priority priority);

    List<Todo> findByCategoryIgnoreCaseOrderByCreatedAtDesc(String category);

    List<Todo> findAllByOrderByCreatedAtDesc();

    @Query("SELECT DISTINCT t.category FROM Todo t WHERE t.category IS NOT NULL AND t.category <> ''")
    List<String> findDistinctCategories();

    @Query("SELECT COUNT(t) FROM Todo t WHERE t.completed = true")
    long countCompleted();

    @Query("SELECT COUNT(t) FROM Todo t WHERE t.completed = false")
    long countPending();

    @Query("SELECT COUNT(t) FROM Todo t WHERE t.priority = :priority")
    long countByPriority(Priority priority);
}
