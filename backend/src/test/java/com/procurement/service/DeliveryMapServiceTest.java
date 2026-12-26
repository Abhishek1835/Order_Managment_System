package com.procurement.service;

import com.procurement.dto.DeliveryMapDto;
import com.procurement.entity.*;
import com.procurement.repository.PurchaseOrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DeliveryMapServiceTest {

    @Mock PurchaseOrderRepository poRepo;
    @InjectMocks DeliveryMapService service;

    @Test
    void aggregatesSendingAndReceivingStateTotalsAndEstimatesProgress() {
        Supplier s = new Supplier();
        s.setSupplierId(1L);
        s.setCompanyName("Apex Steel");
        s.setCity("Pune");
        s.setState("Maharashtra");
        s.setLatitude(18.5204);
        s.setLongitude(73.8567);

        DeliverySite site = new DeliverySite();
        site.setDeliverySiteId(2L);
        site.setName("Bengaluru Assembly Plant");
        site.setCity("Bengaluru");
        site.setState("Karnataka");
        site.setLatitude(12.9716);
        site.setLongitude(77.5946);

        PurchaseRequisition req = new PurchaseRequisition();
        req.setItemDescription("Steel Plates");
        req.setQuantity(20);

        PurchaseOrder po = new PurchaseOrder();
        po.setPurchaseOrderId(10L);
        po.setPoNumber("PO-2026-0001");
        po.setSupplier(s);
        po.setDeliverySite(site);
        po.setRequisition(req);
        po.setOrderDate(LocalDate.now().minusDays(5));
        po.setExpectedDeliveryDate(LocalDate.now().plusDays(5));
        po.setTotalAmount(new BigDecimal("50000.00"));
        po.setStatus(PurchaseOrderStatus.ISSUED);

        when(poRepo.findAll()).thenReturn(List.of(po));

        DeliveryMapDto.Response res = service.getMapData(null, null, null, null, null, false);

        assertEquals(1, res.routes().size());
        assertEquals(1, res.summary().inTransit());
        assertEquals("Maharashtra", res.sendingTotals().get(0).state());
        assertEquals("Karnataka", res.receivingTotals().get(0).state());
        assertTrue(res.routes().get(0).estimatedProgress() > 0.3 && res.routes().get(0).estimatedProgress() < 0.7);
    }

    @Test
    void estimatedProgressForReceivedIsOneAndCancelledIsZero() {
        PurchaseOrder received = new PurchaseOrder();
        received.setStatus(PurchaseOrderStatus.RECEIVED);
        assertEquals(1.0, DeliveryMapService.computeEstimatedProgress(received, LocalDate.now()));

        PurchaseOrder cancelled = new PurchaseOrder();
        cancelled.setStatus(PurchaseOrderStatus.CANCELLED);
        assertEquals(0.0, DeliveryMapService.computeEstimatedProgress(cancelled, LocalDate.now()));
    }
}
