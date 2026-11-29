package com.ensiad.campusmarket.dto.annonce;

import com.ensiad.campusmarket.domain.entity.Photo;

public record PhotoResponse(
        Long id,
        int ordre,
        String url
) {
    public static PhotoResponse from(Photo photo) {
        return new PhotoResponse(photo.getId(), photo.getOrdre(), photo.getUrl());
    }
}
