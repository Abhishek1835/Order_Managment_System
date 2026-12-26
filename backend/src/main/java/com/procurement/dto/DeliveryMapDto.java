package com.procurement.dto;

import com.procurement.entity.PurchaseOrderStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class DeliveryMapDto {

    public record RouteItem(
            Long purchaseOrderId,
            String poNumber,
            Long supplierId,
            String supplierName,
            String fromCity,
            String fromState,
            Double fromLat,
            Double fromLng,
            Long deliverySiteId,
            String toSiteName,
            String toCity,
            String toState,
            Double toLat,
            Double toLng,
            String itemDescription,
            Integer quantity,
            BigDecimal totalAmount,
            LocalDate orderDate,
            LocalDate expectedDeliveryDate,
            PurchaseOrderStatus status,
            boolean overdue,
            double estimatedProgress
    ) {}

    public record StateTotal(
            String state,
            long ordersSent,
            long ordersReceived,
            long pendingOrders,
            long overdueOrders,
            BigDecimal totalValue
    ) {}

    public record SummaryCounts(
            long inTransit,
            long received,
            long overdue,
            BigDecimal totalValue
    ) {}

    public record Response(
            List<RouteItem> routes,
            List<StateTotal> sendingTotals,
            List<StateTotal> receivingTotals,
            SummaryCounts summary
    ) {}
}
