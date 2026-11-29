package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.exception.BusinessException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PhotoStorageServiceTest {

    private static final byte[] VALID_PNG = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00};
    private static final byte[] VALID_JPEG = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00};
    private static final byte[] VALID_WEBP = new byte[]{'R', 'I', 'F', 'F', 0x00, 0x00, 0x00, 0x00, 'W', 'E', 'B', 'P', 0x00};

    @TempDir
    Path tempDir;

    @Test
    void storeAll_shouldAcceptValidImagesWithUuidNames() throws Exception {
        PhotoStorageService service = new PhotoStorageService(tempDir.toString());

        List<MultipartFile> files = List.of(
                new MockMultipartFile("photos", "photo1.png", "image/png", VALID_PNG),
                new MockMultipartFile("photos", "photo2.jpg", "image/jpeg", VALID_JPEG),
                new MockMultipartFile("photos", "photo3.webp", "image/webp", VALID_WEBP)
        );

        List<String> urls = service.storeAll(files);

        assertThat(urls).hasSize(3);
        assertThat(urls.get(0)).matches("^/photos/[0-9a-f-]{36}\\.png$");
        assertThat(urls.get(1)).matches("^/photos/[0-9a-f-]{36}\\.jpg$");
        assertThat(urls.get(2)).matches("^/photos/[0-9a-f-]{36}\\.webp$");
        assertThat(Files.list(tempDir).count()).isEqualTo(3);

        service.deleteUrls(urls);
        assertThat(Files.list(tempDir).count()).isZero();
    }

    @Test
    void storeAll_shouldRollbackBatchWhenOneFileHasSpoofedExtension() throws Exception {
        PhotoStorageService service = new PhotoStorageService(tempDir.toString());

        MockMultipartFile valid = new MockMultipartFile("photos", "ok.jpg", "image/jpeg", VALID_JPEG);
        MockMultipartFile spoofed = new MockMultipartFile("photos", "fake.jpg", "image/jpeg", "not-an-image".getBytes());

        assertThatThrownBy(() -> service.storeAll(List.of(valid, spoofed)))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));

        // Aucun fichier résiduel sur disque si une photo du lot est invalide
        assertThat(Files.list(tempDir).count()).isZero();
    }

    @Test
    void storeAll_shouldRejectMoreThan5PhotosOrOversizedFile() {
        PhotoStorageService service = new PhotoStorageService(tempDir.toString());

        List<MultipartFile> sixFiles = List.of(
                new MockMultipartFile("photos", "1.png", "image/png", VALID_PNG),
                new MockMultipartFile("photos", "2.png", "image/png", VALID_PNG),
                new MockMultipartFile("photos", "3.png", "image/png", VALID_PNG),
                new MockMultipartFile("photos", "4.png", "image/png", VALID_PNG),
                new MockMultipartFile("photos", "5.png", "image/png", VALID_PNG),
                new MockMultipartFile("photos", "6.png", "image/png", VALID_PNG)
        );

        assertThatThrownBy(() -> service.storeAll(sixFiles))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));

        byte[] oversized = new byte[(5 * 1024 * 1024) + 10];
        System.arraycopy(VALID_PNG, 0, oversized, 0, VALID_PNG.length);
        MockMultipartFile bigFile = new MockMultipartFile("photos", "big.png", "image/png", oversized);

        assertThatThrownBy(() -> service.storeAll(List.of(bigFile)))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void loadPhoto_shouldRejectPathTraversalAttempts() {
        PhotoStorageService service = new PhotoStorageService(tempDir.toString());

        assertThatThrownBy(() -> service.loadPhoto("../secret.png"))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }
}
