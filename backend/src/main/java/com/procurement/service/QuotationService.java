package com.procurement.service;

import com.procurement.dto.*;
import com.procurement.entity.*;
import com.procurement.exception.BusinessRuleException;
import com.procurement.exception.ConflictException;
import com.procurement.exception.ResourceNotFoundException;
import com.procurement.repository.QuotationRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class QuotationService {

    private static final Set<String> ALLOWED_SORTS = Set.of(
            "quotationId", "quotationNumber", "quotationDate", "validityDate",
            "quotedAmount", "deliveryDays", "status"
    );

    private static final Set<QuotationStatus> DELETABLE_STATUSES = EnumSet.of(
            QuotationStatus.RECEIVED, QuotationStatus.REJECTED, QuotationStatus.EXPIRED
    );

    private final QuotationRepository quotationRepository;
    private final SupplierService supplierService;
    private final PurchaseRequisitionService requisitionService;

    public QuotationService(QuotationRepository quotationRepository,
                            SupplierService supplierService,
                            PurchaseRequisitionService requisitionService) {
        this.quotationRepository = quotationRepository;
        this.supplierService = supplierService;
        this.requisitionService = requisitionService;
    }

    @Transactional(readOnly = true)
    public PageResponse<QuotationDto> list(String search, String status, Long requisitionId, Long supplierId, int page, int size, String sort) {
        Pageable pageable = ServiceUtils.buildPageable(page, size, sort, "quotationId", ALLOWED_SORTS);

        Specification<Quotation> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                Join<Quotation, Supplier> supplierJoin = root.join("supplier");
                Join<Quotation, PurchaseRequisition> reqJoin = root.join("requisition");
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("quotationNumber")), pattern),
                        cb.like(cb.lower(supplierJoin.get("companyName")), pattern),
                        cb.like(cb.lower(reqJoin.get("requestNumber")), pattern),
                        cb.like(cb.lower(reqJoin.get("itemDescription")), pattern)
                ));
            }
            if (status != null && !status.isBlank()) {
                predicates.add(cb.equal(root.get("status"), parseStatus(status)));
            }
            if (requisitionId != null) {
                predicates.add(cb.equal(root.get("requisition").get("requisitionId"), requisitionId));
            }
            if (supplierId != null) {
                predicates.add(cb.equal(root.get("supplier").get("supplierId"), supplierId));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Quotation> result = quotationRepository.findAll(spec, pageable);
        List<QuotationDto> content = result.getContent().stream().map(this::toDto).toList();
        return new PageResponse<>(
                content, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages(),
                result.isFirst(), result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public QuotationDto getById(Long id) {
        return toDto(findOrThrow(id));
    }

    @Transactional
    public QuotationDto create(QuotationDto dto) {
        String quotationNumber = (dto.getQuotationNumber() == null || dto.getQuotationNumber().isBlank())
                ? ServiceUtils.nextSequentialCode("QT",
                quotationRepository.findQuotationNumbersByPrefix(ServiceUtils.currentYearPrefix("QT")))
                : dto.getQuotationNumber().trim();

        if (quotationRepository.existsByQuotationNumberIgnoreCase(quotationNumber)) {
            throw new ConflictException("Quotation number '" + quotationNumber + "' already exists.");
        }

        Supplier supplier = supplierService.findOrThrow(dto.getSupplierId());
        if (supplier.getStatus() != SupplierStatus.ACTIVE) {
            throw new BusinessRuleException("Quotations can only be recorded for ACTIVE suppliers.");
        }

        PurchaseRequisition req = requisitionService.findOrThrow(dto.getRequisitionId());
        if (req.getStatus() != RequisitionStatus.SUBMITTED && req.getStatus() != RequisitionStatus.APPROVED) {
            throw new BusinessRuleException(
                    "Quotations can only be created for SUBMITTED or APPROVED requisitions. Current status: " + req.getStatus() + "."
            );
        }

        validateBusinessRules(dto);

        Quotation q = new Quotation();
        q.setQuotationNumber(quotationNumber);
        q.setSupplier(supplier);
        q.setRequisition(req);
        q.setQuotationDate(dto.getQuotationDate());
        q.setValidityDate(dto.getValidityDate());
        q.setQuotedAmount(dto.getQuotedAmount());
        q.setDeliveryDays(dto.getDeliveryDays());
        q.setStatus(dto.getStatus() == null ? QuotationStatus.RECEIVED : dto.getStatus());

        return toDto(quotationRepository.save(q));
    }

    @Transactional
    public QuotationDto update(Long id, QuotationDto dto) {
        Quotation q = findOrThrow(id);
        String quotationNumber = (dto.getQuotationNumber() == null || dto.getQuotationNumber().isBlank())
                ? q.getQuotationNumber()
                : dto.getQuotationNumber().trim();

        if (quotationRepository.existsByQuotationNumberIgnoreCaseAndQuotationIdNot(quotationNumber, id)) {
            throw new ConflictException("Quotation number '" + quotationNumber + "' already exists.");
        }

        Supplier supplier = supplierService.findOrThrow(dto.getSupplierId());
        if (supplier.getStatus() != SupplierStatus.ACTIVE && !supplier.getSupplierId().equals(q.getSupplier().getSupplierId())) {
            throw new BusinessRuleException("Quotations can only be assigned to ACTIVE suppliers.");
        }

        PurchaseRequisition req = requisitionService.findOrThrow(dto.getRequisitionId());
        if (!req.getRequisitionId().equals(q.getRequisition().getRequisitionId())
                && req.getStatus() != RequisitionStatus.SUBMITTED && req.getStatus() != RequisitionStatus.APPROVED) {
            throw new BusinessRuleException("Quotations can only be linked to SUBMITTED or APPROVED requisitions.");
        }

        validateBusinessRules(dto);

        q.setQuotationNumber(quotationNumber);
        q.setSupplier(supplier);
        q.setRequisition(req);
        q.setQuotationDate(dto.getQuotationDate());
        q.setValidityDate(dto.getValidityDate());
        q.setQuotedAmount(dto.getQuotedAmount());
        q.setDeliveryDays(dto.getDeliveryDays());
        if (dto.getStatus() != null) {
            q.setStatus(dto.getStatus());
        }

        return toDto(quotationRepository.save(q));
    }

    @Transactional
    public QuotationDto accept(Long id) {
        Quotation target = findOrThrow(id);
        if (target.getStatus() == QuotationStatus.EXPIRED) {
            throw new BusinessRuleException("An expired quotation cannot be accepted.");
        }
        if (target.getStatus() == QuotationStatus.REJECTED) {
            throw new BusinessRuleException("A rejected quotation cannot be accepted.");
        }

        Long reqId = target.getRequisition().getRequisitionId();
        List<Quotation> peers = quotationRepository.findByRequisitionRequisitionIdOrderByQuotedAmountAscDeliveryDaysAsc(reqId);
        for (Quotation peer : peers) {
            if (peer.getQuotationId().equals(target.getQuotationId())) {
                peer.setStatus(QuotationStatus.ACCEPTED);
            } else if (peer.getStatus() != QuotationStatus.EXPIRED) {
                peer.setStatus(QuotationStatus.REJECTED);
            }
            quotationRepository.save(peer);
        }
        return toDto(target);
    }

    @Transactional(readOnly = true)
    public QuotationComparisonResponse compareForRequisition(Long requisitionId) {
        PurchaseRequisition req = requisitionService.findOrThrow(requisitionId);
        List<Quotation> quotes = quotationRepository
                .findByRequisitionRequisitionIdOrderByQuotedAmountAscDeliveryDaysAsc(requisitionId);

        BigDecimal minAmount = quotes.stream()
                .map(Quotation::getQuotedAmount)
                .min(BigDecimal::compareTo)
                .orElse(null);
        Integer minDays = quotes.stream()
                .map(Quotation::getDeliveryDays)
                .min(Integer::compareTo)
                .orElse(null);

        List<QuotationComparisonItemDto> items = quotes.stream()
                .map(q -> new QuotationComparisonItemDto(
                        q.getQuotationId(),
                        q.getQuotationNumber(),
                        q.getSupplier().getSupplierId(),
                        q.getSupplier().getSupplierCode(),
                        q.getSupplier().getCompanyName(),
                        q.getQuotationDate(),
                        q.getValidityDate(),
                        q.getQuotedAmount(),
                        q.getDeliveryDays(),
                        q.getStatus(),
                        minAmount != null && q.getQuotedAmount().compareTo(minAmount) == 0,
                        minDays != null && Objects.equals(q.getDeliveryDays(), minDays)
                ))
                .toList();

        return new QuotationComparisonResponse(
                req.getRequisitionId(),
                req.getRequestNumber(),
                req.getItemDescription(),
                req.getQuantity(),
                req.getEstimatedPrice(),
                req.getStatus(),
                items
        );
    }

    @Transactional
    public void delete(Long id) {
        Quotation q = findOrThrow(id);
        if (!DELETABLE_STATUSES.contains(q.getStatus())) {
            throw new ConflictException(
                    "Only RECEIVED, REJECTED, or EXPIRED quotations can be deleted. Current status: " + q.getStatus() + "."
            );
        }
        quotationRepository.delete(q);
    }

    Quotation findOrThrow(Long id) {
        return quotationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + id));
    }

    private void validateBusinessRules(QuotationDto dto) {
        List<FieldErrorItem> errors = new ArrayList<>();
        if (dto.getValidityDate() != null && dto.getQuotationDate() != null
                && dto.getValidityDate().isBefore(dto.getQuotationDate())) {
            errors.add(new FieldErrorItem("validityDate", "Validity date cannot be before quotation date"));
        }
        if (dto.getQuotedAmount() == null || dto.getQuotedAmount().compareTo(BigDecimal.ZERO) <= 0) {
            errors.add(new FieldErrorItem("quotedAmount", "Quoted amount must be greater than zero"));
        }
        if (dto.getDeliveryDays() == null || dto.getDeliveryDays() < 0) {
            errors.add(new FieldErrorItem("deliveryDays", "Delivery days cannot be negative"));
        }
        if (!errors.isEmpty()) {
            throw new BusinessRuleException("Quotation validation failed.", errors);
        }
    }

    private QuotationStatus parseStatus(String raw) {
        try {
            return QuotationStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("Invalid quotation status: " + raw + ".");
        }
    }

    private QuotationDto toDto(Quotation q) {
        QuotationDto dto = new QuotationDto();
        dto.setQuotationId(q.getQuotationId());
        dto.setQuotationNumber(q.getQuotationNumber());
        dto.setSupplierId(q.getSupplier().getSupplierId());
        dto.setSupplierCode(q.getSupplier().getSupplierCode());
        dto.setSupplierName(q.getSupplier().getCompanyName());
        dto.setRequisitionId(q.getRequisition().getRequisitionId());
        dto.setRequestNumber(q.getRequisition().getRequestNumber());
        dto.setRequisitionItem(q.getRequisition().getItemDescription());
        dto.setQuotationDate(q.getQuotationDate());
        dto.setValidityDate(q.getValidityDate());
        dto.setQuotedAmount(q.getQuotedAmount());
        dto.setDeliveryDays(q.getDeliveryDays());
        dto.setStatus(q.getStatus());
        return dto;
    }
}
