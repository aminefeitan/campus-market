package com.ensiad.campusmarket.dto.moderation;

import com.ensiad.campusmarket.domain.enums.DecisionModeration;
import jakarta.validation.constraints.NotNull;

public record DecisionModerationRequest(
        @NotNull(message = "La décision de modération est obligatoire.")
        DecisionModeration decision
) {
}
