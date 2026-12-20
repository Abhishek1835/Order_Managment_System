package com.procurement.service;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.time.Year;
import java.util.List;
import java.util.Set;

public final class ServiceUtils {

    private ServiceUtils() {
    }

    public static Pageable buildPageable(int page, int size, String sortParam, String defaultProperty, Set<String> allowedProperties) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        if (sortParam == null || sortParam.isBlank()) {
            return PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, defaultProperty));
        }

        String[] parts = sortParam.split(",");
        String property = parts[0].trim();
        if (!allowedProperties.contains(property)) {
            property = defaultProperty;
        }
        Sort.Direction direction = (parts.length > 1 && parts[1].trim().equalsIgnoreCase("asc"))
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;

        return PageRequest.of(safePage, safeSize, Sort.by(direction, property));
    }

    public static String nextSequentialCode(String codePrefix, List<String> existingNumbers) {
        int year = Year.now().getValue();
        String prefix = codePrefix + "-" + year + "-";
        int maxSeq = 0;
        for (String num : existingNumbers) {
            if (num != null && num.startsWith(prefix)) {
                String suffix = num.substring(prefix.length());
                try {
                    int val = Integer.parseInt(suffix);
                    if (val > maxSeq) {
                        maxSeq = val;
                    }
                } catch (NumberFormatException ignored) {
                    // ignore non-numeric custom suffix
                }
            }
        }
        return String.format("%s%04d", prefix, maxSeq + 1);
    }

    public static String currentYearPrefix(String codePrefix) {
        return codePrefix + "-" + Year.now().getValue() + "-";
    }
}
