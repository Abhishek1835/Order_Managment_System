package com.procurement.service;

import com.procurement.dto.DashboardSummaryDto;
import com.procurement.dto.PurchaseOrderDto;
import com.procurement.dto.RequisitionDto;
import com.procurement.entity.PurchaseOrderStatus;
import com.procurement.entity.QuotationStatus;
import com.procurement.entity.RequisitionStatus;
import com.procurement.repository.PurchaseOrderRepository;
import com.procurement.repository.PurchaseRequisitionRepository;
import com.procurement.repository.QuotationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private static final List<PurchaseOrderStatus> OPEN_PO_STATUSES = List.of(
            PurchaseOrderStatus.DRAFT,
            PurchaseOrderStatus.ISSUED,
            PurchaseOrderStatus.PARTIALLY_RECEIVED
    );

    private static final List<PurchaseOrderStatus> ACTIVE_DELIVERY_STATUSES = List.of(
            PurchaseOrderStatus.ISSUED,
            PurchaseOrderStatus.PARTIALLY_RECEIVED
    );

    private final PurchaseRequisitionRepository requisitionRepository;
    private final QuotationRepository quotationRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final PurchaseOrderService purchaseOrderService;
    private final PurchaseRequisitionService requisitionService;

    public DashboardService(PurchaseRequisitionRepository requisitionRepository,
                            QuotationRepository quotationRepository,
                            PurchaseOrderRepository purchaseOrderRepository,
                            PurchaseOrderService purchaseOrderService,
                            PurchaseRequisitionService requisitionService) {
        this.requisitionRepository = requisitionRepository;
        this.quotationRepository = quotationRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.purchaseOrderService = purchaseOrderService;
        this.requisitionService = requisitionService;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary() {
        LocalDate today = LocalDate.now();
        LocalDate nextWeek = today.plusDays(7);

        long openRequisitions = requisitionRepository.countByStatus(RequisitionStatus.DRAFT)
                + requisitionRepository.countByStatus(RequisitionStatus.SUBMITTED)
                + requisitionRepository.countByStatus(RequisitionStatus.APPROVED);

        long quotationsAwaitingReview = quotationRepository.countByStatus(QuotationStatus.RECEIVED)
                + quotationRepository.countByStatus(QuotationStatus.UNDER_REVIEW);

        long openPurchaseOrders = purchaseOrderRepository.countByStatusIn(OPEN_PO_STATUSES);
        BigDecimal outstandingOrderValue = purchaseOrderRepository.sumTotalAmountByStatusIn(OPEN_PO_STATUSES);
        long delayedOrders = purchaseOrderRepository.countDelayedOrders(ACTIVE_DELIVERY_STATUSES, today);

        Map<String, Long> reqCounts = new LinkedHashMap<>();
        for (RequisitionStatus s : EnumSet.allOf(RequisitionStatus.class)) {
            reqCounts.put(s.name(), requisitionRepository.countByStatus(s));
        }

        Map<String, Long> qtCounts = new LinkedHashMap<>();
        for (QuotationStatus s : EnumSet.allOf(QuotationStatus.class)) {
            qtCounts.put(s.name(), quotationRepository.countByStatus(s));
        }

        Map<String, Long> poCounts = new LinkedHashMap<>();
        for (PurchaseOrderStatus s : EnumSet.allOf(PurchaseOrderStatus.class)) {
            poCounts.put(s.name(), purchaseOrderRepository.countByStatus(s));
        }

        List<PurchaseOrderDto> upcoming = purchaseOrderRepository
                .findUpcomingDeliveries(ACTIVE_DELIVERY_STATUSES, today, nextWeek)
                .stream()
                .map(purchaseOrderService::toDto)
                .toList();

        List<PurchaseOrderDto> delayed = purchaseOrderRepository
                .findDelayedOrders(ACTIVE_DELIVERY_STATUSES, today)
                .stream()
                .map(purchaseOrderService::toDto)
                .toList();

        List<RequisitionDto> recent = requisitionRepository
                .findTop5ByOrderByRequestDateDescRequisitionIdDesc()
                .stream()
                .map(requisitionService::toDto)
                .toList();

        return new DashboardSummaryDto(
                openRequisitions,
                quotationsAwaitingReview,
                openPurchaseOrders,
                outstandingOrderValue == null ? BigDecimal.ZERO : outstandingOrderValue,
                delayedOrders,
                reqCounts,
                qtCounts,
                poCounts,
                upcoming,
                delayed,
                recent
        );
    }
}
