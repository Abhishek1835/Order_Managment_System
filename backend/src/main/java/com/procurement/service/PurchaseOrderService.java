package com.procurement.service;

import com.procurement.dto.FieldErrorItem;
import com.procurement.dto.PageResponse;
import com.procurement.dto.PurchaseOrderDto;
import com.procurement.entity.*;
import com.procurement.exception.BusinessRuleException;
import com.procurement.exception.ConflictException;
import com.procurement.exception.ResourceNotFoundException;
import com.procurement.repository.PurchaseOrderRepository;
import com.procurement.repository.QuotationRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
public class PurchaseOrderService {

    private static final Set<String> ALLOWED_SORTS = Set.of(
            "purchaseOrderId", "poNumber", "orderDate", "expectedDeliveryDate", "totalAmount", "status"
    );

    private static final Map<PurchaseOrderStatus, Set<PurchaseOrderStatus>> ALLOWED_TRANSITIONS = Map.of(
            PurchaseOrderStatus.DRAFT, EnumSet.of(PurchaseOrderStatus.ISSUED, PurchaseOrderStatus.CANCELLED),
            PurchaseOrderStatus.ISSUED, EnumSet.of(PurchaseOrderStatus.PARTIALLY_RECEIVED, PurchaseOrderStatus.RECEIVED, PurchaseOrderStatus.CANCELLED),
            PurchaseOrderStatus.PARTIALLY_RECEIVED, EnumSet.of(PurchaseOrderStatus.RECEIVED),
            PurchaseOrderStatus.RECEIVED, EnumSet.noneOf(PurchaseOrderStatus.class),
            PurchaseOrderStatus.CANCELLED, EnumSet.noneOf(PurchaseOrderStatus.class)
    );

    private final PurchaseOrderRepository purchaseOrderRepository;
    private final SupplierService supplierService;
    private final PurchaseRequisitionService requisitionService;
    private final QuotationRepository quotationRepository;
    private final DeliverySiteService deliverySiteService;

    public PurchaseOrderService(PurchaseOrderRepository purchaseOrderRepository,
                                SupplierService supplierService,
                                PurchaseRequisitionService requisitionService,
                                QuotationRepository quotationRepository,
                                DeliverySiteService deliverySiteService) {
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.supplierService = supplierService;
        this.requisitionService = requisitionService;
        this.quotationRepository = quotationRepository;
        this.deliverySiteService = deliverySiteService;
    }

    @Transactional(readOnly = true)
    public PageResponse<PurchaseOrderDto> list(String search, String status, int page, int size, String sort) {
        Pageable pageable = ServiceUtils.buildPageable(page, size, sort, "purchaseOrderId", ALLOWED_SORTS);

        Specification<PurchaseOrder> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                Join<PurchaseOrder, Supplier> supplierJoin = root.join("supplier");
                Join<PurchaseOrder, PurchaseRequisition> reqJoin = root.join("requisition");
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("poNumber")), pattern),
                        cb.like(cb.lower(supplierJoin.get("companyName")), pattern),
                        cb.like(cb.lower(reqJoin.get("requestNumber")), pattern),
                        cb.like(cb.lower(reqJoin.get("itemDescription")), pattern)
                ));
            }
            if (status != null && !status.isBlank()) {
                predicates.add(cb.equal(root.get("status"), parseStatus(status)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<PurchaseOrder> result = purchaseOrderRepository.findAll(spec, pageable);
        List<PurchaseOrderDto> content = result.getContent().stream().map(this::toDto).toList();
        return new PageResponse<>(
                content, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages(),
                result.isFirst(), result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public PurchaseOrderDto getById(Long id) {
        return toDto(findOrThrow(id));
    }

    @Transactional
    public PurchaseOrderDto create(PurchaseOrderDto dto) {
        String poNumber = (dto.getPoNumber() == null || dto.getPoNumber().isBlank())
                ? ServiceUtils.nextSequentialCode("PO",
                purchaseOrderRepository.findPoNumbersByPrefix(ServiceUtils.currentYearPrefix("PO")))
                : dto.getPoNumber().trim();

        if (purchaseOrderRepository.existsByPoNumberIgnoreCase(poNumber)) {
            throw new ConflictException("PO number '" + poNumber + "' already exists.");
        }

        Supplier supplier = supplierService.findOrThrow(dto.getSupplierId());
        if (supplier.getStatus() != SupplierStatus.ACTIVE) {
            throw new BusinessRuleException("Purchase orders can only be created for ACTIVE suppliers.");
        }

        PurchaseRequisition req = requisitionService.findOrThrow(dto.getRequisitionId());
        if (req.getStatus() != RequisitionStatus.APPROVED) {
            throw new BusinessRuleException(
                    "Purchase orders can only be created for APPROVED requisitions. Current status: " + req.getStatus() + "."
            );
        }

        BigDecimal amount = dto.getTotalAmount();
        if (amount == null) {
            amount = quotationRepository
                    .findFirstByRequisitionRequisitionIdAndStatusOrderByQuotedAmountAsc(
                            req.getRequisitionId(), QuotationStatus.ACCEPTED)
                    .map(Quotation::getQuotedAmount)
                    .orElse(null);
        }

        validateBusinessRules(dto.getOrderDate(), dto.getExpectedDeliveryDate(), amount);

        if (dto.getDeliverySiteId() == null) {
            throw new BusinessRuleException("Delivery site is required for new purchase orders.",
                    List.of(new FieldErrorItem("deliverySiteId", "Please select a receiving plant / delivery site")));
        }
        DeliverySite site = deliverySiteService.findOrThrow(dto.getDeliverySiteId());

        PurchaseOrder po = new PurchaseOrder();
        po.setPoNumber(poNumber);
        po.setSupplier(supplier);
        po.setRequisition(req);
        po.setDeliverySite(site);
        po.setOrderDate(dto.getOrderDate());
        po.setExpectedDeliveryDate(dto.getExpectedDeliveryDate());
        po.setTotalAmount(amount);
        po.setStatus(dto.getStatus() == null ? PurchaseOrderStatus.DRAFT : dto.getStatus());

        return toDto(purchaseOrderRepository.save(po));
    }

    @Transactional
    public PurchaseOrderDto update(Long id, PurchaseOrderDto dto) {
        PurchaseOrder po = findOrThrow(id);
        String poNumber = (dto.getPoNumber() == null || dto.getPoNumber().isBlank())
                ? po.getPoNumber()
                : dto.getPoNumber().trim();

        if (purchaseOrderRepository.existsByPoNumberIgnoreCaseAndPurchaseOrderIdNot(poNumber, id)) {
            throw new ConflictException("PO number '" + poNumber + "' already exists.");
        }

        Supplier supplier = supplierService.findOrThrow(dto.getSupplierId());
        if (supplier.getStatus() != SupplierStatus.ACTIVE && !supplier.getSupplierId().equals(po.getSupplier().getSupplierId())) {
            throw new BusinessRuleException("Purchase orders can only be assigned to ACTIVE suppliers.");
        }

        PurchaseRequisition req = requisitionService.findOrThrow(dto.getRequisitionId());
        if (!req.getRequisitionId().equals(po.getRequisition().getRequisitionId())
                && req.getStatus() != RequisitionStatus.APPROVED) {
            throw new BusinessRuleException("Purchase orders can only be linked to APPROVED requisitions.");
        }

        BigDecimal amount = dto.getTotalAmount() == null ? po.getTotalAmount() : dto.getTotalAmount();
        validateBusinessRules(dto.getOrderDate(), dto.getExpectedDeliveryDate(), amount);

        if (dto.getStatus() != null && dto.getStatus() != po.getStatus()) {
            validateTransition(po.getStatus(), dto.getStatus());
            po.setStatus(dto.getStatus());
        }

        po.setPoNumber(poNumber);
        po.setSupplier(supplier);
        po.setRequisition(req);
        if (dto.getDeliverySiteId() != null) {
            po.setDeliverySite(deliverySiteService.findOrThrow(dto.getDeliverySiteId()));
        }
        po.setOrderDate(dto.getOrderDate());
        po.setExpectedDeliveryDate(dto.getExpectedDeliveryDate());
        po.setTotalAmount(amount);

        return toDto(purchaseOrderRepository.save(po));
    }

    @Transactional
    public PurchaseOrderDto updateStatus(Long id, String rawStatus) {
        PurchaseOrder po = findOrThrow(id);
        PurchaseOrderStatus next = parseStatus(rawStatus);
        if (next != po.getStatus()) {
            validateTransition(po.getStatus(), next);
            po.setStatus(next);
            po = purchaseOrderRepository.save(po);
        }
        return toDto(po);
    }

    @Transactional
    public void delete(Long id) {
        PurchaseOrder po = findOrThrow(id);
        if (po.getStatus() != PurchaseOrderStatus.DRAFT) {
            throw new ConflictException("Only DRAFT purchase orders can be deleted. Current status: " + po.getStatus() + ".");
        }
        purchaseOrderRepository.delete(po);
    }

    PurchaseOrder findOrThrow(Long id) {
        return purchaseOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));
    }

    private void validateBusinessRules(LocalDate orderDate, LocalDate expectedDeliveryDate, BigDecimal totalAmount) {
        List<FieldErrorItem> errors = new ArrayList<>();
        if (expectedDeliveryDate != null && orderDate != null && expectedDeliveryDate.isBefore(orderDate)) {
            errors.add(new FieldErrorItem("expectedDeliveryDate", "Expected delivery date cannot be before order date"));
        }
        if (totalAmount == null || totalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            errors.add(new FieldErrorItem("totalAmount", "Total amount must be greater than zero"));
        }
        if (!errors.isEmpty()) {
            throw new BusinessRuleException("Purchase order validation failed.", errors);
        }
    }

    private void validateTransition(PurchaseOrderStatus current, PurchaseOrderStatus next) {
        Set<PurchaseOrderStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(current, Set.of());
        if (!allowed.contains(next)) {
            throw new BusinessRuleException(String.format(
                    "Illegal purchase order status transition: %s -> %s. Allowed next statuses: %s.",
                    current, next, allowed.isEmpty() ? "none" : allowed
            ));
        }
    }

    private PurchaseOrderStatus parseStatus(String raw) {
        try {
            return PurchaseOrderStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("Invalid purchase order status: " + raw + ".");
        }
    }

    public PurchaseOrderDto toDto(PurchaseOrder po) {
        PurchaseOrderDto dto = new PurchaseOrderDto();
        dto.setPurchaseOrderId(po.getPurchaseOrderId());
        dto.setPoNumber(po.getPoNumber());
        dto.setSupplierId(po.getSupplier().getSupplierId());
        dto.setSupplierCode(po.getSupplier().getSupplierCode());
        dto.setSupplierName(po.getSupplier().getCompanyName());
        dto.setRequisitionId(po.getRequisition().getRequisitionId());
        dto.setRequestNumber(po.getRequisition().getRequestNumber());
        dto.setRequisitionItem(po.getRequisition().getItemDescription());
        if (po.getDeliverySite() != null) {
            dto.setDeliverySiteId(po.getDeliverySite().getDeliverySiteId());
            dto.setDeliverySiteName(po.getDeliverySite().getName());
            dto.setDeliverySiteCity(po.getDeliverySite().getCity());
            dto.setDeliverySiteState(po.getDeliverySite().getState());
        }
        dto.setOrderDate(po.getOrderDate());
        dto.setExpectedDeliveryDate(po.getExpectedDeliveryDate());
        dto.setTotalAmount(po.getTotalAmount());
        dto.setStatus(po.getStatus());

        boolean isOpen = po.getStatus() == PurchaseOrderStatus.ISSUED
                || po.getStatus() == PurchaseOrderStatus.PARTIALLY_RECEIVED;
        dto.setOverdue(isOpen && po.getExpectedDeliveryDate() != null
                && po.getExpectedDeliveryDate().isBefore(LocalDate.now()));
        return dto;
    }
}
