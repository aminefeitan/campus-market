package com.ensiad.campusmarket.dto.error;

public record FieldErrorDetail(
        String field,
        String message
) {
}
