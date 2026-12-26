package com.procurement.service;

import com.procurement.dto.PurchaseOrderDto;
import com.procurement.dto.RequisitionDto;
import com.procurement.entity.*;
import com.procurement.exception.BusinessRuleException;
import com.procurement.exception.ConflictException;
import com.procurement.repository.PurchaseOrderRepository;
import com.procurement.repository.PurchaseRequisitionRepository;
import com.procurement.repository.QuotationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkflowRulesTest {

    @Mock PurchaseRequisitionRepository requisitionRepository;
    @Mock ProductService productService;
    @Mock QuotationRepository quotationRepository;
    @Mock PurchaseOrderRepository purchaseOrderRepository;
    @Mock SupplierService supplierService;
    @Mock DeliverySiteService deliverySiteService;

    @InjectMocks PurchaseRequisitionService requisitionService;

    @Test
    void requisitionRequiredDateBeforeRequestDateThrowsBadRequest() {
        RequisitionDto dto = new RequisitionDto();
        dto.setRequestNumber("REQ-TEST-1");
        dto.setRequestDate(LocalDate.of(2026, 12, 20));
        dto.setRequiredDate(LocalDate.of(2026, 12, 10));
        dto.setDepartment("CNC");
        dto.setRequestedBy("Alice");
        dto.setItemDescription("End Mill");
        dto.setQuantity(5);
        dto.setEstimatedPrice(BigDecimal.valueOf(500));

        when(requisitionRepository.existsByRequestNumberIgnoreCase("REQ-TEST-1")).thenReturn(false);

        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> requisitionService.create(dto));
        assertFalse(ex.getFieldErrors().isEmpty());
        assertEquals("requiredDate", ex.getFieldErrors().get(0).field());
    }

    @Test
    void requisitionIllegalStatusTransitionDraftToApprovedThrowsBadRequest() {
        PurchaseRequisition req = new PurchaseRequisition();
        req.setRequisitionId(10L);
        req.setStatus(RequisitionStatus.DRAFT);
        when(requisitionRepository.findById(10L)).thenReturn(Optional.of(req));

        assertThrows(BusinessRuleException.class, () -> requisitionService.updateStatus(10L, "APPROVED"));
    }

    @Test
    void deleteNonDraftRequisitionThrowsConflict() {
        PurchaseRequisition req = new PurchaseRequisition();
        req.setRequisitionId(11L);
        req.setStatus(RequisitionStatus.APPROVED);
        when(requisitionRepository.findById(11L)).thenReturn(Optional.of(req));

        assertThrows(ConflictException.class, () -> requisitionService.delete(11L));
    }

    @Test
    void purchaseOrderRejectsExpectedDeliveryBeforeOrderDate() {
        PurchaseOrderService poService = new PurchaseOrderService(
                purchaseOrderRepository, supplierService, requisitionService, quotationRepository, deliverySiteService);

        Supplier active = new Supplier();
        active.setSupplierId(1L);
        active.setStatus(SupplierStatus.ACTIVE);

        PurchaseRequisition approved = new PurchaseRequisition();
        approved.setRequisitionId(2L);
        approved.setStatus(RequisitionStatus.APPROVED);

        PurchaseOrderDto dto = new PurchaseOrderDto();
        dto.setPoNumber("PO-TEST-1");
        dto.setSupplierId(1L);
        dto.setRequisitionId(2L);
        dto.setOrderDate(LocalDate.of(2026, 12, 20));
        dto.setExpectedDeliveryDate(LocalDate.of(2026, 12, 15));
        dto.setTotalAmount(BigDecimal.valueOf(12000));

        when(purchaseOrderRepository.existsByPoNumberIgnoreCase("PO-TEST-1")).thenReturn(false);
        when(supplierService.findOrThrow(1L)).thenReturn(active);
        when(requisitionRepository.findById(2L)).thenReturn(Optional.of(approved));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> poService.create(dto));
        assertTrue(ex.getFieldErrors().stream().anyMatch(e -> e.field().equals("expectedDeliveryDate")));
    }
}
