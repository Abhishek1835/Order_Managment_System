package com.procurement.dto;

import com.procurement.entity.QuotationStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public class QuotationDto {

    private Long quotationId;

    @Size(max = 50, message = "Quotation number must not exceed 50 characters")
    private String quotationNumber;

    @NotNull(message = "Supplier is required")
    private Long supplierId;
    private String supplierCode;
    private String supplierName;

    @NotNull(message = "Requisition is required")
    private Long requisitionId;
    private String requestNumber;
    private String requisitionItem;

    @NotNull(message = "Quotation date is required")
    private LocalDate quotationDate;

    @NotNull(message = "Validity date is required")
    private LocalDate validityDate;

    @NotNull(message = "Quoted amount is required")
    @DecimalMin(value = "0.01", inclusive = true, message = "Quoted amount must be greater than zero")
    private BigDecimal quotedAmount;

    @NotNull(message = "Delivery days is required")
    @Min(value = 0, message = "Delivery days cannot be negative")
    private Integer deliveryDays;

    private QuotationStatus status = QuotationStatus.RECEIVED;

    public Long getQuotationId() {
        return quotationId;
    }

    public void setQuotationId(Long quotationId) {
        this.quotationId = quotationId;
    }

    public String getQuotationNumber() {
        return quotationNumber;
    }

    public void setQuotationNumber(String quotationNumber) {
        this.quotationNumber = quotationNumber;
    }

    public Long getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(Long supplierId) {
        this.supplierId = supplierId;
    }

    public String getSupplierCode() {
        return supplierCode;
    }

    public void setSupplierCode(String supplierCode) {
        this.supplierCode = supplierCode;
    }

    public String getSupplierName() {
        return supplierName;
    }

    public void setSupplierName(String supplierName) {
        this.supplierName = supplierName;
    }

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

    public String getRequisitionItem() {
        return requisitionItem;
    }

    public void setRequisitionItem(String requisitionItem) {
        this.requisitionItem = requisitionItem;
    }

    public LocalDate getQuotationDate() {
        return quotationDate;
    }

    public void setQuotationDate(LocalDate quotationDate) {
        this.quotationDate = quotationDate;
    }

    public LocalDate getValidityDate() {
        return validityDate;
    }

    public void setValidityDate(LocalDate validityDate) {
        this.validityDate = validityDate;
    }

    public BigDecimal getQuotedAmount() {
        return quotedAmount;
    }

    public void setQuotedAmount(BigDecimal quotedAmount) {
        this.quotedAmount = quotedAmount;
    }

    public Integer getDeliveryDays() {
        return deliveryDays;
    }

    public void setDeliveryDays(Integer deliveryDays) {
        this.deliveryDays = deliveryDays;
    }

    public QuotationStatus getStatus() {
        return status;
    }

    public void setStatus(QuotationStatus status) {
        this.status = status;
    }
}
