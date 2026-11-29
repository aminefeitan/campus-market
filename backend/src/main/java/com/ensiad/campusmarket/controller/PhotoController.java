package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.service.PhotoStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/photos")
@Tag(name = "Photos", description = "Accès public aux photos d'annonces")
public class PhotoController {

    private final PhotoStorageService photoStorageService;

    public PhotoController(PhotoStorageService photoStorageService) {
        this.photoStorageService = photoStorageService;
    }

    @GetMapping("/{filename}")
    @Operation(summary = "Télécharge une photo stockée par son nom UUID")
    public ResponseEntity<Resource> getPhoto(@PathVariable String filename) {
        PhotoStorageService.LoadedPhoto loaded = photoStorageService.loadPhoto(filename);
        return ResponseEntity.ok()
                .contentType(loaded.mediaType())
                .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                .body(loaded.resource());
    }
}
