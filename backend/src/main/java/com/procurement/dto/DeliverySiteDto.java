package com.procurement.dto;

public record DeliverySiteDto(
        Long deliverySiteId,
        String name,
        String city,
        String state,
        Double latitude,
        Double longitude
) {
}
