package com.procurement.repository;

import com.procurement.entity.PurchaseOrder;
import com.procurement.entity.PurchaseOrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long>, JpaSpecificationExecutor<PurchaseOrder> {
    boolean existsByPoNumberIgnoreCase(String poNumber);
    boolean existsByPoNumberIgnoreCaseAndPurchaseOrderIdNot(String poNumber, Long purchaseOrderId);
    long countBySupplierSupplierId(Long supplierId);
    long countByRequisitionRequisitionId(Long requisitionId);
    long countByStatus(PurchaseOrderStatus status);
    long countByStatusIn(Collection<PurchaseOrderStatus> statuses);

    @Query("SELECT COALESCE(SUM(po.totalAmount), 0) FROM PurchaseOrder po WHERE po.status IN :statuses")
    BigDecimal sumTotalAmountByStatusIn(@Param("statuses") Collection<PurchaseOrderStatus> statuses);

    @Query("SELECT COUNT(po) FROM PurchaseOrder po WHERE po.status IN :statuses AND po.expectedDeliveryDate < :today")
    long countDelayedOrders(@Param("statuses") Collection<PurchaseOrderStatus> statuses, @Param("today") LocalDate today);

    @Query("SELECT po FROM PurchaseOrder po JOIN FETCH po.supplier JOIN FETCH po.requisition " +
            "WHERE po.status IN :statuses AND po.expectedDeliveryDate BETWEEN :from AND :to " +
            "ORDER BY po.expectedDeliveryDate ASC")
    List<PurchaseOrder> findUpcomingDeliveries(
            @Param("statuses") Collection<PurchaseOrderStatus> statuses,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to);

    @Query("SELECT po FROM PurchaseOrder po JOIN FETCH po.supplier JOIN FETCH po.requisition " +
            "WHERE po.status IN :statuses AND po.expectedDeliveryDate < :today " +
            "ORDER BY po.expectedDeliveryDate ASC")
    List<PurchaseOrder> findDelayedOrders(
            @Param("statuses") Collection<PurchaseOrderStatus> statuses,
            @Param("today") LocalDate today);

    @Query("SELECT po.poNumber FROM PurchaseOrder po WHERE po.poNumber LIKE :prefix%")
    List<String> findPoNumbersByPrefix(@Param("prefix") String prefix);
}
