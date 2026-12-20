package com.procurement.repository;

import com.procurement.entity.Quotation;
import com.procurement.entity.QuotationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface QuotationRepository extends JpaRepository<Quotation, Long>, JpaSpecificationExecutor<Quotation> {
    boolean existsByQuotationNumberIgnoreCase(String quotationNumber);
    boolean existsByQuotationNumberIgnoreCaseAndQuotationIdNot(String quotationNumber, Long quotationId);
    long countBySupplierSupplierId(Long supplierId);
    long countByRequisitionRequisitionId(Long requisitionId);
    long countByStatus(QuotationStatus status);

    List<Quotation> findByRequisitionRequisitionIdOrderByQuotedAmountAscDeliveryDaysAsc(Long requisitionId);
    Optional<Quotation> findFirstByRequisitionRequisitionIdAndStatusOrderByQuotedAmountAsc(Long requisitionId, QuotationStatus status);

    @Query("SELECT q.quotationNumber FROM Quotation q WHERE q.quotationNumber LIKE :prefix%")
    List<String> findQuotationNumbersByPrefix(@Param("prefix") String prefix);
}
