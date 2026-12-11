package com.ensiad.campusmarket.dto.avis;

import java.util.List;
import java.util.Map;

public record AvisSummaryResponse(
        double moyenneNote,
        long totalAvis,
        Map<Integer, Long> distribution,
        double vendeurMoyenneNote,
        long vendeurTotalAvis,
        List<AvisResponse> avis
) {
}
