package com.procurement.dto;

import com.procurement.entity.QuotationStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record QuotationComparisonItemDto(
        Long quotationId,
        String quotationNumber,
        Long supplierId,
        String supplierCode,
        String supplierName,
        LocalDate quotationDate,
        LocalDate validityDate,
        BigDecimal quotedAmount,
        Integer deliveryDays,
        QuotationStatus status,
        boolean lowestPrice,
        boolean fastestDelivery
) {
}
