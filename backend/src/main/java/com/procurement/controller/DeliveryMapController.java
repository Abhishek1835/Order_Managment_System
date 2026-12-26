package com.procurement.controller;

import com.procurement.dto.DeliveryMapDto;
import com.procurement.service.DeliveryMapService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/delivery-map")
@Tag(name = "Delivery Map", description = "Estimated supplier-to-plant delivery routes and state totals")
public class DeliveryMapController {

    private final DeliveryMapService deliveryMapService;

    public DeliveryMapController(DeliveryMapService deliveryMapService) {
        this.deliveryMapService = deliveryMapService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EXECUTIVE')")
    public ResponseEntity<DeliveryMapDto.Response> getDeliveryMap(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) String state,
            @RequestParam(defaultValue = "false") boolean overdueOnly) {
        return ResponseEntity.ok(deliveryMapService.getMapData(status, from, to, supplierId, state, overdueOnly));
    }
}
