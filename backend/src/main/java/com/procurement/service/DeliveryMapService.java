package com.procurement.service;

import com.procurement.dto.DeliveryMapDto;
import com.procurement.entity.DeliverySite;
import com.procurement.entity.PurchaseOrder;
import com.procurement.entity.PurchaseOrderStatus;
import com.procurement.entity.Supplier;
import com.procurement.repository.PurchaseOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class DeliveryMapService {

    private final PurchaseOrderRepository purchaseOrderRepository;

    public DeliveryMapService(PurchaseOrderRepository purchaseOrderRepository) {
        this.purchaseOrderRepository = purchaseOrderRepository;
    }

    @Transactional(readOnly = true)
    public DeliveryMapDto.Response getMapData(
            String statusFilter,
            LocalDate fromDate,
            LocalDate toDate,
            Long supplierId,
            String stateFilter,
            boolean overdueOnly) {

        LocalDate today = LocalDate.now();
        List<PurchaseOrder> all = purchaseOrderRepository.findAll();

        List<DeliveryMapDto.RouteItem> routes = new ArrayList<>();
        Map<String, MutableStateTotal> sending = new TreeMap<>();
        Map<String, MutableStateTotal> receiving = new TreeMap<>();

        long inTransitCount = 0;
        long receivedCount = 0;
        long overdueCount = 0;
        BigDecimal totalValue = BigDecimal.ZERO;

        for (PurchaseOrder po : all) {
            Supplier s = po.getSupplier();
            DeliverySite site = po.getDeliverySite();
            if (s == null || site == null || s.getLatitude() == null || s.getLongitude() == null
                    || site.getLatitude() == null || site.getLongitude() == null) {
                continue;
            }

            boolean isOpen = po.getStatus() == PurchaseOrderStatus.ISSUED
                    || po.getStatus() == PurchaseOrderStatus.PARTIALLY_RECEIVED;
            boolean isOverdue = isOpen && po.getExpectedDeliveryDate() != null
                    && po.getExpectedDeliveryDate().isBefore(today);

            if (statusFilter != null && !statusFilter.isBlank()
                    && !po.getStatus().name().equalsIgnoreCase(statusFilter.trim())) {
                continue;
            }
            if (fromDate != null && po.getOrderDate().isBefore(fromDate)) {
                continue;
            }
            if (toDate != null && po.getOrderDate().isAfter(toDate)) {
                continue;
            }
            if (supplierId != null && !supplierId.equals(s.getSupplierId())) {
                continue;
            }
            if (stateFilter != null && !stateFilter.isBlank()) {
                String sf = stateFilter.trim();
                boolean matchFrom = s.getState() != null && s.getState().equalsIgnoreCase(sf);
                boolean matchTo = site.getState() != null && site.getState().equalsIgnoreCase(sf);
                if (!matchFrom && !matchTo) {
                    continue;
                }
            }
            if (overdueOnly && !isOverdue) {
                continue;
            }

            double progress = computeEstimatedProgress(po, today);
            String fromState = s.getState() == null ? "Unknown" : s.getState();
            String toState = site.getState() == null ? "Unknown" : site.getState();
            BigDecimal amt = po.getTotalAmount() == null ? BigDecimal.ZERO : po.getTotalAmount();

            routes.add(new DeliveryMapDto.RouteItem(
                    po.getPurchaseOrderId(),
                    po.getPoNumber(),
                    s.getSupplierId(),
                    s.getCompanyName(),
                    s.getCity(),
                    fromState,
                    s.getLatitude(),
                    s.getLongitude(),
                    site.getDeliverySiteId(),
                    site.getName(),
                    site.getCity(),
                    toState,
                    site.getLatitude(),
                    site.getLongitude(),
                    po.getRequisition().getItemDescription(),
                    po.getRequisition().getQuantity(),
                    amt,
                    po.getOrderDate(),
                    po.getExpectedDeliveryDate(),
                    po.getStatus(),
                    isOverdue,
                    progress
            ));

            if (isOpen) inTransitCount++;
            if (po.getStatus() == PurchaseOrderStatus.RECEIVED) receivedCount++;
            if (isOverdue) overdueCount++;
            totalValue = totalValue.add(amt);

            MutableStateTotal stFrom = sending.computeIfAbsent(fromState, MutableStateTotal::new);
            stFrom.ordersSent++;
            if (po.getStatus() == PurchaseOrderStatus.RECEIVED) stFrom.ordersReceived++;
            if (isOpen || po.getStatus() == PurchaseOrderStatus.DRAFT) stFrom.pendingOrders++;
            if (isOverdue) stFrom.overdueOrders++;
            stFrom.totalValue = stFrom.totalValue.add(amt);

            MutableStateTotal stTo = receiving.computeIfAbsent(toState, MutableStateTotal::new);
            stTo.ordersSent++;
            if (po.getStatus() == PurchaseOrderStatus.RECEIVED) stTo.ordersReceived++;
            if (isOpen || po.getStatus() == PurchaseOrderStatus.DRAFT) stTo.pendingOrders++;
            if (isOverdue) stTo.overdueOrders++;
            stTo.totalValue = stTo.totalValue.add(amt);
        }

        List<DeliveryMapDto.StateTotal> sendingTotals = sending.values().stream().map(MutableStateTotal::toDto).toList();
        List<DeliveryMapDto.StateTotal> receivingTotals = receiving.values().stream().map(MutableStateTotal::toDto).toList();

        return new DeliveryMapDto.Response(
                routes,
                sendingTotals,
                receivingTotals,
                new DeliveryMapDto.SummaryCounts(inTransitCount, receivedCount, overdueCount, totalValue)
        );
    }

    /**
     * Estimates route progress purely from orderDate and expectedDeliveryDate (no live GPS).
     */
    public static double computeEstimatedProgress(PurchaseOrder po, LocalDate today) {
        if (po.getStatus() == PurchaseOrderStatus.RECEIVED) return 1.0;
        if (po.getStatus() == PurchaseOrderStatus.DRAFT) return 0.05;
        if (po.getStatus() == PurchaseOrderStatus.CANCELLED) return 0.0;

        LocalDate start = po.getOrderDate();
        LocalDate end = po.getExpectedDeliveryDate();
        if (start == null || end == null || !end.isAfter(start)) return 0.5;

        long totalDays = ChronoUnit.DAYS.between(start, end);
        long elapsedDays = ChronoUnit.DAYS.between(start, today);
        if (elapsedDays <= 0) return 0.08;
        if (elapsedDays >= totalDays) return 0.92; // Not yet marked RECEIVED
        return Math.max(0.08, Math.min(0.92, (double) elapsedDays / totalDays));
    }

    private static class MutableStateTotal {
        final String state;
        long ordersSent = 0;
        long ordersReceived = 0;
        long pendingOrders = 0;
        long overdueOrders = 0;
        BigDecimal totalValue = BigDecimal.ZERO;

        MutableStateTotal(String state) {
            this.state = state;
        }

        DeliveryMapDto.StateTotal toDto() {
            return new DeliveryMapDto.StateTotal(state, ordersSent, ordersReceived, pendingOrders, overdueOrders, totalValue);
        }
    }
}
