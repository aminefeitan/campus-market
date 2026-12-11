package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.dto.error.FieldErrorDetail;
import com.ensiad.campusmarket.exception.BusinessException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class PhotoStorageService {

    private static final Logger log = LoggerFactory.getLogger(PhotoStorageService.class);

    public static final int MIN_PHOTOS = 1;
    public static final int MAX_PHOTOS = 5;
    public static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    private static final Pattern SAFE_FILENAME_PATTERN = Pattern
            .compile("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(jpg|png|webp)$");

    private final Path uploadDir;

    public PhotoStorageService(
            @Value("${campusmarket.storage.upload-dir:/var/campusmarket/uploads/photos}") String uploadDirRaw) {
        this.uploadDir = Paths.get(uploadDirRaw).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadDir);
        } catch (IOException ex) {
            throw new IllegalStateException(
                    "Impossible d'initialiser le répertoire de stockage des photos : " + this.uploadDir, ex);
        }
    }

    /**
     * Valide et stocke atomiquement entre 1 et 5 photos (jpg/png/webp, <= 5 Mo,
     * vérification magic bytes).
     * Si une seule photo est invalide ou échoue, toutes les photos déjà écrites
     * pour ce lot sont supprimées.
     */
    public List<String> storeAll(List<MultipartFile> files) {
        if (files == null || files.size() < MIN_PHOTOS || files.size() > MAX_PHOTOS) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "PHOTOS_NOMBRE_INVALIDE",
                    "Vous devez fournir entre 1 et 5 photos.",
                    List.of(new FieldErrorDetail("photos", "Vous devez fournir entre 1 et 5 photos.")));
        }

        List<ValidatedPhoto> validated = new ArrayList<>(files.size());
        for (int i = 0; i < files.size(); i++) {
            MultipartFile file = files.get(i);
            if (file == null || file.isEmpty()) {
                throw photoValidationError("Le fichier photo #" + (i + 1) + " est vide.");
            }
            if (file.getSize() > MAX_FILE_SIZE_BYTES) {
                throw photoValidationError("Chaque photo ne doit pas dépasser 5 Mo.");
            }
            byte[] content;
            try {
                content = file.getBytes();
            } catch (IOException ex) {
                throw photoValidationError("Impossible de lire le fichier photo #" + (i + 1) + ".");
            }
            if (content.length > MAX_FILE_SIZE_BYTES) {
                throw photoValidationError("Chaque photo ne doit pas dépasser 5 Mo.");
            }
            String extension = detectImageExtension(content);
            if (extension == null) {
                throw photoValidationError("Format d'image invalide (autorisés : JPG, PNG, WebP).");
            }
            validated.add(new ValidatedPhoto(UUID.randomUUID() + extension, content));
        }

        List<String> storedUrls = new ArrayList<>(validated.size());
        try {
            for (ValidatedPhoto item : validated) {
                Path target = resolveSafePath(item.filename());
                Files.write(target, item.bytes());
                storedUrls.add("/photos/" + item.filename());
            }
            return storedUrls;
        } catch (IOException | RuntimeException ex) {
            deleteUrls(storedUrls);
            throw new BusinessException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "STOCKAGE_PHOTO_ERREUR",
                    "Erreur lors de l'enregistrement des photos.");
        }
    }

    /**
     * Stocke une image PNG générée pour les données de démonstration.
     */
    public String storeSeedPng(byte[] content) {
        if (content == null || !".png".equals(detectImageExtension(content))) {
            throw photoValidationError("Image PNG de démonstration invalide.");
        }
        String filename = UUID.randomUUID() + ".png";
        Path target = resolveSafePath(filename);
        try {
            Files.write(target, content);
            return "/photos/" + filename;
        } catch (IOException ex) {
            throw new BusinessException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "STOCKAGE_PHOTO_ERREUR",
                    "Impossible d'écrire la photo de démonstration.");
        }
    }

    public String storeImageBytes(byte[] content) {
        if (content == null || content.length == 0) {
            throw photoValidationError("Le fichier image est vide.");
        }
        if (content.length > MAX_FILE_SIZE_BYTES) {
            throw photoValidationError("Chaque photo ne doit pas dépasser 5 Mo.");
        }
        String extension = detectImageExtension(content);
        if (extension == null) {
            throw photoValidationError("Format d'image invalide (autorisés : JPG, PNG, WebP).");
        }
        String filename = UUID.randomUUID() + extension;
        Path target = resolveSafePath(filename);
        try {
            Files.write(target, content);
            return "/photos/" + filename;
        } catch (IOException ex) {
            throw new BusinessException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "STOCKAGE_PHOTO_ERREUR",
                    "Impossible d'enregistrer l'image.");
        }
    }

    public LoadedPhoto loadPhoto(String filename) {
        if (filename == null || !SAFE_FILENAME_PATTERN.matcher(filename).matches()) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "PHOTO_INTROUVABLE", "Photo introuvable.");
        }

        Path target = resolveSafePath(filename);
        if (!Files.exists(target) || !Files.isRegularFile(target)) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "PHOTO_INTROUVABLE", "Photo introuvable.");
        }

        try {
            Resource resource = new UrlResource(target.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new BusinessException(HttpStatus.NOT_FOUND, "PHOTO_INTROUVABLE", "Photo introuvable.");
            }
            MediaType mediaType = resolveMediaType(filename);
            return new LoadedPhoto(resource, mediaType);
        } catch (MalformedURLException ex) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "PHOTO_INTROUVABLE", "Photo introuvable.");
        }
    }

    public void deleteUrls(Collection<String> urls) {
        if (urls == null || urls.isEmpty()) {
            return;
        }
        for (String url : urls) {
            if (url == null || !url.startsWith("/photos/")) {
                continue;
            }
            String filename = url.substring("/photos/".length());
            if (!SAFE_FILENAME_PATTERN.matcher(filename).matches()) {
                continue;
            }
            try {
                Path target = resolveSafePath(filename);
                Files.deleteIfExists(target);
            } catch (IOException ex) {
                log.warn("Impossible de supprimer le fichier photo {}", filename, ex);
            }
        }
    }

    private Path resolveSafePath(String filename) {
        Path resolved = uploadDir.resolve(filename).normalize();
        if (!resolved.startsWith(uploadDir)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "CHEMIN_INVALIDE", "Nom de fichier invalide.");
        }
        return resolved;
    }

    private String detectImageExtension(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return ".jpg";
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return ".png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return ".webp";
        }
        return null;
    }

    private MediaType resolveMediaType(String filename) {
        if (filename.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (filename.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }
        return MediaType.IMAGE_JPEG;
    }

    private BusinessException photoValidationError(String message) {
        return new BusinessException(
                HttpStatus.BAD_REQUEST,
                "PHOTO_INVALIDE",
                message,
                List.of(new FieldErrorDetail("photos", message)));
    }

    private record ValidatedPhoto(String filename, byte[] bytes) {
    }

    public record LoadedPhoto(Resource resource, MediaType mediaType) {
    }
}
