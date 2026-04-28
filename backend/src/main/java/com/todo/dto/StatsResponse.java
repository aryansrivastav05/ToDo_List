package com.todo.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StatsResponse {
    private long total;
    private long completed;
    private long pending;
    private long highPriority;
    private long mediumPriority;
    private long lowPriority;
}
