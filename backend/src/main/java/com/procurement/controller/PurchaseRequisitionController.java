package com.procurement.controller;

import com.procurement.dto.PageResponse;
import com.procurement.dto.QuotationComparisonResponse;
import com.procurement.dto.RequisitionDto;
import com.procurement.dto.StatusUpdateRequest;
import com.procurement.service.PurchaseRequisitionService;
import com.procurement.service.QuotationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/requisitions")
@Tag(name = "Requisitions", description = "Purchase requisition workflow and quotation comparison")
public class PurchaseRequisitionController {

    private final PurchaseRequisitionService requisitionService;
    private final QuotationService quotationService;

    public PurchaseRequisitionController(PurchaseRequisitionService requisitionService,
                                         QuotationService quotationService) {
        this.requisitionService = requisitionService;
        this.quotationService = quotationService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EXECUTIVE', 'REQUESTER')")
    public ResponseEntity<PageResponse<RequisitionDto>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        return ResponseEntity.ok(requisitionService.list(search, status, page, size, sort));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EXECUTIVE', 'REQUESTER')")
    public ResponseEntity<RequisitionDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(requisitionService.getById(id));
    }

    @GetMapping("/{id}/comparison")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EXECUTIVE')")
    public ResponseEntity<QuotationComparisonResponse> compareQuotations(@PathVariable Long id) {
        return ResponseEntity.ok(quotationService.compareForRequisition(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'REQUESTER')")
    public ResponseEntity<RequisitionDto> create(@Valid @RequestBody RequisitionDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(requisitionService.create(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'REQUESTER')")
    public ResponseEntity<RequisitionDto> update(@PathVariable Long id, @Valid @RequestBody RequisitionDto dto) {
        return ResponseEntity.ok(requisitionService.update(id, dto));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'REQUESTER')")
    public ResponseEntity<RequisitionDto> updateStatus(@PathVariable Long id,
                                                       @Valid @RequestBody StatusUpdateRequest request) {
        return ResponseEntity.ok(requisitionService.updateStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'REQUESTER')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        requisitionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
