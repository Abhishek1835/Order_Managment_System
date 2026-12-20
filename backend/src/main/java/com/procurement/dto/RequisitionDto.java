package com.procurement.dto;

import com.procurement.entity.RequisitionStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public class RequisitionDto {

    private Long requisitionId;

    @Size(max = 50, message = "Request number must not exceed 50 characters")
    private String requestNumber;

    @NotNull(message = "Request date is required")
    private LocalDate requestDate;

    @NotNull(message = "Required date is required")
    private LocalDate requiredDate;

    @NotBlank(message = "Department is required")
    @Size(max = 100, message = "Department must not exceed 100 characters")
    private String department;

    @NotBlank(message = "Requested by is required")
    @Size(max = 120, message = "Requested by must not exceed 120 characters")
    private String requestedBy;

    private RequisitionStatus status = RequisitionStatus.DRAFT;

    @Size(max = 500, message = "Remarks must not exceed 500 characters")
    private String remarks;

    private Long productId;
    private String productName;
    private String productSku;

    @NotBlank(message = "Item description is required")
    @Size(max = 255, message = "Item description must not exceed 255 characters")
    private String itemDescription;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be greater than zero")
    private Integer quantity;

    @NotNull(message = "Estimated price is required")
    @DecimalMin(value = "0.00", inclusive = true, message = "Estimated price cannot be negative")
    private BigDecimal estimatedPrice;

    private long quotationCount;
    private long purchaseOrderCount;

    public Long getRequisitionId() {
        return requisitionId;
    }

    public void setRequisitionId(Long requisitionId) {
        this.requisitionId = requisitionId;
    }

    public String getRequestNumber() {
        return requestNumber;
    }

    public void setRequestNumber(String requestNumber) {
        this.requestNumber = requestNumber;
    }

    public LocalDate getRequestDate() {
        return requestDate;
    }

    public void setRequestDate(LocalDate requestDate) {
        this.requestDate = requestDate;
    }

    public LocalDate getRequiredDate() {
        return requiredDate;
    }

    public void setRequiredDate(LocalDate requiredDate) {
        this.requiredDate = requiredDate;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getRequestedBy() {
        return requestedBy;
    }

    public void setRequestedBy(String requestedBy) {
        this.requestedBy = requestedBy;
    }

    public RequisitionStatus getStatus() {
        return status;
    }

    public void setStatus(RequisitionStatus status) {
        this.status = status;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public String getProductSku() {
        return productSku;
    }

    public void setProductSku(String productSku) {
        this.productSku = productSku;
    }

    public String getItemDescription() {
        return itemDescription;
    }

    public void setItemDescription(String itemDescription) {
        this.itemDescription = itemDescription;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getEstimatedPrice() {
        return estimatedPrice;
    }

    public void setEstimatedPrice(BigDecimal estimatedPrice) {
        this.estimatedPrice = estimatedPrice;
    }

    public long getQuotationCount() {
        return quotationCount;
    }

    public void setQuotationCount(long quotationCount) {
        this.quotationCount = quotationCount;
    }

    public long getPurchaseOrderCount() {
        return purchaseOrderCount;
    }

    public void setPurchaseOrderCount(long purchaseOrderCount) {
        this.purchaseOrderCount = purchaseOrderCount;
    }
}
