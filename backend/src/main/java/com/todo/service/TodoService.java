package com.todo.service;

import com.todo.dto.StatsResponse;
import com.todo.dto.TodoRequest;
import com.todo.dto.TodoResponse;
import com.todo.entity.Priority;
import com.todo.entity.Todo;
import com.todo.repository.TodoRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TodoService {

    private final TodoRepository todoRepository;

    // ─── Queries ─────────────────────────────────────────────────────────────

    public List<TodoResponse> getAllTodos() {
        return todoRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public TodoResponse getTodoById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public List<TodoResponse> getTodosByCompleted(boolean completed) {
        return todoRepository.findByCompletedOrderByCreatedAtDesc(completed)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<TodoResponse> getTodosByPriority(Priority priority) {
        return todoRepository.findByPriorityOrderByCreatedAtDesc(priority)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<TodoResponse> getTodosByCategory(String category) {
        return todoRepository.findByCategoryIgnoreCaseOrderByCreatedAtDesc(category)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<String> getCategories() {
        return todoRepository.findDistinctCategories();
    }

    public StatsResponse getStats() {
        long total = todoRepository.count();
        long completed = todoRepository.countCompleted();
        long pending = todoRepository.countPending();
        long high = todoRepository.countByPriority(Priority.HIGH);
        long medium = todoRepository.countByPriority(Priority.MEDIUM);
        long low = todoRepository.countByPriority(Priority.LOW);
        return StatsResponse.builder()
                .total(total)
                .completed(completed)
                .pending(pending)
                .highPriority(high)
                .mediumPriority(medium)
                .lowPriority(low)
                .build();
    }

    // ─── Mutations ────────────────────────────────────────────────────────────

    @Transactional
    public TodoResponse createTodo(TodoRequest request) {
        Todo todo = Todo.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .priority(request.getPriority())
                .category(request.getCategory())
                .dueDate(request.getDueDate())
                .completed(false)
                .build();
        Todo saved = todoRepository.save(todo);
        log.info("Created todo id={} title='{}'", saved.getId(), saved.getTitle());
        return toResponse(saved);
    }

    @Transactional
    public TodoResponse updateTodo(Long id, TodoRequest request) {
        Todo todo = findOrThrow(id);
        todo.setTitle(request.getTitle());
        todo.setDescription(request.getDescription());
        todo.setPriority(request.getPriority());
        todo.setCategory(request.getCategory());
        todo.setDueDate(request.getDueDate());
        todo.setCompleted(request.isCompleted());
        log.info("Updated todo id={}", id);
        return toResponse(todoRepository.save(todo));
    }

    @Transactional
    public TodoResponse toggleComplete(Long id) {
        Todo todo = findOrThrow(id);
        todo.setCompleted(!todo.isCompleted());
        log.info("Toggled todo id={} -> completed={}", id, todo.isCompleted());
        return toResponse(todoRepository.save(todo));
    }

    @Transactional
    public void deleteTodo(Long id) {
        Todo todo = findOrThrow(id);
        todoRepository.delete(todo);
        log.info("Deleted todo id={}", id);
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    private Todo findOrThrow(Long id) {
        return todoRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Todo not found with id: " + id));
    }

    private TodoResponse toResponse(Todo todo) {
        return TodoResponse.builder()
                .id(todo.getId())
                .title(todo.getTitle())
                .description(todo.getDescription())
                .completed(todo.isCompleted())
                .priority(todo.getPriority())
                .category(todo.getCategory())
                .dueDate(todo.getDueDate())
                .createdAt(todo.getCreatedAt())
                .updatedAt(todo.getUpdatedAt())
                .build();
    }
}
