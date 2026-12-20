package com.procurement.repository;

import com.procurement.entity.PurchaseRequisition;
import com.procurement.entity.RequisitionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PurchaseRequisitionRepository extends JpaRepository<PurchaseRequisition, Long>, JpaSpecificationExecutor<PurchaseRequisition> {
    boolean existsByRequestNumberIgnoreCase(String requestNumber);
    boolean existsByRequestNumberIgnoreCaseAndRequisitionIdNot(String requestNumber, Long requisitionId);
    long countByProductProductId(Long productId);
    long countByStatus(RequisitionStatus status);

    @Query("SELECT r.requestNumber FROM PurchaseRequisition r WHERE r.requestNumber LIKE :prefix%")
    List<String> findRequestNumbersByPrefix(@Param("prefix") String prefix);

    List<PurchaseRequisition> findTop5ByOrderByRequestDateDescRequisitionIdDesc();
}
