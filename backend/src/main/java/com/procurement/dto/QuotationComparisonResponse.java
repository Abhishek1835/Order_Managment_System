package com.procurement.dto;

import com.procurement.entity.RequisitionStatus;
import java.math.BigDecimal;
import java.util.List;

public record QuotationComparisonResponse(
        Long requisitionId,
        String requestNumber,
        String itemDescription,
        Integer quantity,
        BigDecimal estimatedPrice,
        RequisitionStatus requisitionStatus,
        List<QuotationComparisonItemDto> quotations
) {
}
