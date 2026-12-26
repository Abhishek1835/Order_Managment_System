package com.procurement.dto;

import com.procurement.entity.PurchaseOrderStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public class PurchaseOrderDto {

    private Long purchaseOrderId;

    @Size(max = 50, message = "PO number must not exceed 50 characters")
    private String poNumber;

    @NotNull(message = "Supplier is required")
    private Long supplierId;
    private String supplierCode;
    private String supplierName;

    @NotNull(message = "Requisition is required")
    private Long requisitionId;
    private String requestNumber;
    private String requisitionItem;

    private Long deliverySiteId;
    private String deliverySiteName;
    private String deliverySiteCity;
    private String deliverySiteState;

    @NotNull(message = "Order date is required")
    private LocalDate orderDate;

    @NotNull(message = "Expected delivery date is required")
    private LocalDate expectedDeliveryDate;

    @DecimalMin(value = "0.01", inclusive = true, message = "Total amount must be greater than zero")
    private BigDecimal totalAmount;

    private PurchaseOrderStatus status = PurchaseOrderStatus.DRAFT;

    private boolean overdue;

    public Long getPurchaseOrderId() {
        return purchaseOrderId;
    }

    public void setPurchaseOrderId(Long purchaseOrderId) {
        this.purchaseOrderId = purchaseOrderId;
    }

    public String getPoNumber() {
        return poNumber;
    }

    public void setPoNumber(String poNumber) {
        this.poNumber = poNumber;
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

    public Long getDeliverySiteId() {
        return deliverySiteId;
    }

    public void setDeliverySiteId(Long deliverySiteId) {
        this.deliverySiteId = deliverySiteId;
    }

    public String getDeliverySiteName() {
        return deliverySiteName;
    }

    public void setDeliverySiteName(String deliverySiteName) {
        this.deliverySiteName = deliverySiteName;
    }

    public String getDeliverySiteCity() {
        return deliverySiteCity;
    }

    public void setDeliverySiteCity(String deliverySiteCity) {
        this.deliverySiteCity = deliverySiteCity;
    }

    public String getDeliverySiteState() {
        return deliverySiteState;
    }

    public void setDeliverySiteState(String deliverySiteState) {
        this.deliverySiteState = deliverySiteState;
    }

    public LocalDate getOrderDate() {
        return orderDate;
    }

    public void setOrderDate(LocalDate orderDate) {
        this.orderDate = orderDate;
    }

    public LocalDate getExpectedDeliveryDate() {
        return expectedDeliveryDate;
    }

    public void setExpectedDeliveryDate(LocalDate expectedDeliveryDate) {
        this.expectedDeliveryDate = expectedDeliveryDate;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public PurchaseOrderStatus getStatus() {
        return status;
    }

    public void setStatus(PurchaseOrderStatus status) {
        this.status = status;
    }

    public boolean isOverdue() {
        return overdue;
    }

    public void setOverdue(boolean overdue) {
        this.overdue = overdue;
    }
}
