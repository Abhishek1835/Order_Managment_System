package com.procurement.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardSummaryDto(
        long openRequisitions,
        long quotationsAwaitingReview,
        long openPurchaseOrders,
        BigDecimal outstandingOrderValue,
        long delayedOrders,
        Map<String, Long> requisitionStatusCounts,
        Map<String, Long> quotationStatusCounts,
        Map<String, Long> purchaseOrderStatusCounts,
        List<PurchaseOrderDto> upcomingDeliveries,
        List<PurchaseOrderDto> delayedDeliveries,
        List<RequisitionDto> recentRequisitions
) {
}
