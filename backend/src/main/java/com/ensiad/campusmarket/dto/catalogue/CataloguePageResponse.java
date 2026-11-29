package com.ensiad.campusmarket.dto.catalogue;

import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;

import java.util.List;

public record CataloguePageResponse(
        List<AnnonceResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last
) {
}
