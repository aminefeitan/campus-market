package com.ensiad.campusmarket;

import com.ensiad.campusmarket.dto.auth.RegisterRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class AuthRegistrationPerformanceTest {

    private static final int WARMUP_REQUESTS = 2;
    private static final int MEASURED_REQUESTS = 20;
    private static final double MAX_P95_MILLIS = 5_000.0;

    @Autowired
    private TestRestTemplate http;

    @Test
    void registrationEndpoint_reportsReadablePerformanceStatistics() throws IOException {
        String runId = Long.toUnsignedString(System.nanoTime());
        for (int i = 0; i < WARMUP_REQUESTS; i++) {
            assertRegistrationSucceeded(register(runId, i));
        }

        List<Long> latenciesNanos = new ArrayList<>(MEASURED_REQUESTS);
        int successfulRequests = 0;
        long benchmarkStarted = System.nanoTime();
        for (int i = 0; i < MEASURED_REQUESTS; i++) {
            long requestStarted = System.nanoTime();
            ResponseEntity<String> response = register(runId, WARMUP_REQUESTS + i);
            latenciesNanos.add(System.nanoTime() - requestStarted);
            if (response.getStatusCode() == HttpStatus.CREATED) {
                successfulRequests++;
            }
        }
        long benchmarkDurationNanos = System.nanoTime() - benchmarkStarted;

        List<Long> sortedLatencies = latenciesNanos.stream().sorted().toList();
        double averageMs = latenciesNanos.stream().mapToLong(Long::longValue).average().orElse(0) / 1_000_000.0;
        double p95Ms = sortedLatencies.get((int) Math.ceil(sortedLatencies.size() * 0.95) - 1) / 1_000_000.0;
        double maxMs = sortedLatencies.get(sortedLatencies.size() - 1) / 1_000_000.0;
        double durationSeconds = benchmarkDurationNanos / 1_000_000_000.0;
        double throughput = successfulRequests / durationSeconds;
        double successRate = successfulRequests * 100.0 / MEASURED_REQUESTS;

        assertThat(successfulRequests).isEqualTo(MEASURED_REQUESTS);
        assertThat(p95Ms)
                .as("registration P95 response time must stay below %.0f ms", MAX_P95_MILLIS)
                .isLessThan(MAX_P95_MILLIS);

        String report = String.format(
                Locale.ROOT,
                """
                PERFORMANCE TEST SUMMARY
                Endpoint: POST /api/auth/register
                Warm-up requests: %d
                Measured requests: %d
                Successful requests: %d/%d (%.1f%%)
                Average latency: %.2f ms
                P95 latency: %.2f ms
                Maximum latency: %.2f ms
                Throughput: %.2f registrations/s
                Result: PASS
                """,
                WARMUP_REQUESTS,
                MEASURED_REQUESTS,
                successfulRequests,
                MEASURED_REQUESTS,
                successRate,
                averageMs,
                p95Ms,
                maxMs,
                throughput
        );
        Path reportPath = Path.of(System.getProperty("campusmarket.performance.report"));
        Files.writeString(reportPath, report, StandardCharsets.UTF_8);
    }

    private ResponseEntity<String> register(String runId, int index) {
        RegisterRequest request = new RegisterRequest(
                "Performance Test",
                "perf-" + runId + "-" + index + "@ensiad.ma",
                "Performance123",
                "Performance123",
                "+212600001111",
                "GL",
                "2A"
        );
        return http.postForEntity("/api/auth/register", request, String.class);
    }

    private void assertRegistrationSucceeded(ResponseEntity<String> response) {
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }
}
