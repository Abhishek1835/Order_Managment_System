package com.procurement.service;

import com.procurement.dto.SupplierDto;
import com.procurement.entity.Supplier;
import com.procurement.entity.SupplierStatus;
import com.procurement.exception.ConflictException;
import com.procurement.repository.PurchaseOrderRepository;
import com.procurement.repository.QuotationRepository;
import com.procurement.repository.SupplierRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SupplierServiceTest {

    @Mock SupplierRepository supplierRepository;
    @Mock QuotationRepository quotationRepository;
    @Mock PurchaseOrderRepository purchaseOrderRepository;
    @InjectMocks SupplierService supplierService;

    @Test
    void createDuplicateSupplierCodeThrowsConflict() {
        SupplierDto dto = new SupplierDto();
        dto.setSupplierCode("SUP-001");
        dto.setCompanyName("Acme");
        when(supplierRepository.existsBySupplierCodeIgnoreCase("SUP-001")).thenReturn(true);

        assertThrows(ConflictException.class, () -> supplierService.create(dto));
        verify(supplierRepository, never()).save(any());
    }

    @Test
    void deleteReferencedSupplierThrowsConflictWithCounts() {
        Supplier s = new Supplier();
        s.setSupplierId(1L);
        s.setSupplierCode("SUP-001");
        s.setStatus(SupplierStatus.ACTIVE);

        when(supplierRepository.findById(1L)).thenReturn(Optional.of(s));
        when(quotationRepository.countBySupplierSupplierId(1L)).thenReturn(2L);
        when(purchaseOrderRepository.countBySupplierSupplierId(1L)).thenReturn(1L);

        ConflictException ex = assertThrows(ConflictException.class, () -> supplierService.delete(1L));
        assertTrue(ex.getMessage().contains("2 quotation(s)"));
        assertTrue(ex.getMessage().contains("1 purchase order(s)"));
        verify(supplierRepository, never()).delete(any(Supplier.class));
    }
}
