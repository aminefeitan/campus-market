package com.ensiad.campusmarket.dto.error;

import java.time.Instant;
import java.util.List;

public record ApiErrorResponse(
        Instant timestamp,
        int status,
        String code,
        String message,
        List<FieldErrorDetail> fieldErrors
) {
    public static ApiErrorResponse of(int status, String code, String message) {
        return new ApiErrorResponse(Instant.now(), status, code, message, List.of());
    }

    public static ApiErrorResponse of(int status, String code, String message, List<FieldErrorDetail> fieldErrors) {
        return new ApiErrorResponse(
                Instant.now(),
                status,
                code,
                message,
                fieldErrors != null ? fieldErrors : List.of()
        );
    }
}
