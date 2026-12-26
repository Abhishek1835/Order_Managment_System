package com.procurement.service;

import com.procurement.dto.FieldErrorItem;
import com.procurement.dto.PageResponse;
import com.procurement.dto.RequisitionDto;
import com.procurement.entity.AppUser;
import com.procurement.entity.Product;
import com.procurement.entity.PurchaseRequisition;
import com.procurement.entity.RequisitionStatus;
import com.procurement.entity.UserRole;
import com.procurement.exception.AuthException;
import com.procurement.exception.BusinessRuleException;
import com.procurement.exception.ConflictException;
import com.procurement.exception.ResourceNotFoundException;
import com.procurement.repository.PurchaseOrderRepository;
import com.procurement.repository.PurchaseRequisitionRepository;
import com.procurement.repository.QuotationRepository;
import com.procurement.security.SecurityUtils;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class PurchaseRequisitionService {

    private static final Set<String> ALLOWED_SORTS = Set.of(
            "requisitionId", "requestNumber", "requestDate", "requiredDate",
            "department", "requestedBy", "status", "quantity", "estimatedPrice"
    );

    private static final Map<RequisitionStatus, Set<RequisitionStatus>> ALLOWED_TRANSITIONS = Map.of(
            RequisitionStatus.DRAFT, EnumSet.of(RequisitionStatus.SUBMITTED, RequisitionStatus.CANCELLED),
            RequisitionStatus.SUBMITTED, EnumSet.of(RequisitionStatus.APPROVED, RequisitionStatus.REJECTED, RequisitionStatus.CANCELLED),
            RequisitionStatus.APPROVED, EnumSet.of(RequisitionStatus.CLOSED, RequisitionStatus.CANCELLED),
            RequisitionStatus.REJECTED, EnumSet.of(RequisitionStatus.CLOSED),
            RequisitionStatus.CLOSED, EnumSet.noneOf(RequisitionStatus.class),
            RequisitionStatus.CANCELLED, EnumSet.noneOf(RequisitionStatus.class)
    );

    private final PurchaseRequisitionRepository requisitionRepository;
    private final ProductService productService;
    private final QuotationRepository quotationRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;

    public PurchaseRequisitionService(PurchaseRequisitionRepository requisitionRepository,
                                      ProductService productService,
                                      QuotationRepository quotationRepository,
                                      PurchaseOrderRepository purchaseOrderRepository) {
        this.requisitionRepository = requisitionRepository;
        this.productService = productService;
        this.quotationRepository = quotationRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<RequisitionDto> list(String search, String status, int page, int size, String sort) {
        Pageable pageable = ServiceUtils.buildPageable(page, size, sort, "requisitionId", ALLOWED_SORTS);

        Specification<PurchaseRequisition> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("requestNumber")), pattern),
                        cb.like(cb.lower(root.get("department")), pattern),
                        cb.like(cb.lower(root.get("requestedBy")), pattern),
                        cb.like(cb.lower(root.get("itemDescription")), pattern)
                ));
            }
            if (status != null && !status.isBlank()) {
                RequisitionStatus parsed = parseStatus(status);
                predicates.add(cb.equal(root.get("status"), parsed));
            }
            AppUser current = SecurityUtils.getCurrentUser().orElse(null);
            if (current != null && current.getRole() == UserRole.REQUESTER) {
                predicates.add(cb.equal(cb.lower(root.get("requestedBy")), current.getFullName().trim().toLowerCase()));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<PurchaseRequisition> result = requisitionRepository.findAll(spec, pageable);
        List<RequisitionDto> content = result.getContent().stream().map(this::toDto).toList();
        return new PageResponse<>(
                content, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages(),
                result.isFirst(), result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public RequisitionDto getById(Long id) {
        PurchaseRequisition req = findOrThrow(id);
        enforceRequesterOwnership(req);
        return toDto(req);
    }

    @Transactional
    public RequisitionDto create(RequisitionDto dto) {
        String requestNumber = (dto.getRequestNumber() == null || dto.getRequestNumber().isBlank())
                ? ServiceUtils.nextSequentialCode("REQ",
                requisitionRepository.findRequestNumbersByPrefix(ServiceUtils.currentYearPrefix("REQ")))
                : dto.getRequestNumber().trim();

        if (requisitionRepository.existsByRequestNumberIgnoreCase(requestNumber)) {
            throw new ConflictException("Request number '" + requestNumber + "' already exists.");
        }

        // Auto-fill requestedBy and department from the logged-in user when authenticated
        SecurityUtils.getCurrentUser().ifPresent(user -> {
            dto.setRequestedBy(user.getFullName());
            dto.setDepartment(user.getDepartment());
        });

        validateBusinessRules(dto);

        PurchaseRequisition req = new PurchaseRequisition();
        applyFields(req, dto, requestNumber);
        req.setStatus(RequisitionStatus.DRAFT);
        return toDto(requisitionRepository.save(req));
    }

    @Transactional
    public RequisitionDto update(Long id, RequisitionDto dto) {
        PurchaseRequisition req = findOrThrow(id);
        enforceRequesterOwnership(req);

        AppUser current = SecurityUtils.getCurrentUser().orElse(null);
        if (current != null && current.getRole() == UserRole.REQUESTER && req.getStatus() != RequisitionStatus.DRAFT) {
            throw new AuthException(HttpStatus.FORBIDDEN, "Requesters can only edit requisitions in DRAFT status.");
        }

        String requestNumber = (dto.getRequestNumber() == null || dto.getRequestNumber().isBlank())
                ? req.getRequestNumber()
                : dto.getRequestNumber().trim();

        if (requisitionRepository.existsByRequestNumberIgnoreCaseAndRequisitionIdNot(requestNumber, id)) {
            throw new ConflictException("Request number '" + requestNumber + "' already exists.");
        }
        if (current != null && current.getRole() == UserRole.REQUESTER) {
            dto.setRequestedBy(current.getFullName());
            dto.setDepartment(current.getDepartment());
        }
        validateBusinessRules(dto);

        if (dto.getStatus() != null && dto.getStatus() != req.getStatus()) {
            validateTransition(req.getStatus(), dto.getStatus());
            enforceTransitionRole(req.getStatus(), dto.getStatus());
            req.setStatus(dto.getStatus());
        }

        applyFields(req, dto, requestNumber);
        return toDto(requisitionRepository.save(req));
    }

    @Transactional
    public RequisitionDto updateStatus(Long id, String rawStatus) {
        PurchaseRequisition req = findOrThrow(id);
        enforceRequesterOwnership(req);
        RequisitionStatus next = parseStatus(rawStatus);
        if (next != req.getStatus()) {
            validateTransition(req.getStatus(), next);
            enforceTransitionRole(req.getStatus(), next);
            req.setStatus(next);
            req = requisitionRepository.save(req);
        }
        return toDto(req);
    }

    @Transactional
    public void delete(Long id) {
        PurchaseRequisition req = findOrThrow(id);
        enforceRequesterOwnership(req);
        if (req.getStatus() != RequisitionStatus.DRAFT) {
            throw new ConflictException("Only DRAFT requisitions can be deleted. Current status: " + req.getStatus() + ".");
        }
        long quoteCount = quotationRepository.countByRequisitionRequisitionId(id);
        long poCount = purchaseOrderRepository.countByRequisitionRequisitionId(id);
        if (quoteCount > 0 || poCount > 0) {
            throw new ConflictException(String.format(
                    "Requisition cannot be deleted because it is referenced by %d quotation(s) and %d purchase order(s).",
                    quoteCount, poCount
            ));
        }
        requisitionRepository.delete(req);
    }

    PurchaseRequisition findOrThrow(Long id) {
        return requisitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase requisition not found with id: " + id));
    }

    private void validateBusinessRules(RequisitionDto dto) {
        List<FieldErrorItem> errors = new ArrayList<>();
        if (dto.getRequiredDate() != null && dto.getRequestDate() != null
                && dto.getRequiredDate().isBefore(dto.getRequestDate())) {
            errors.add(new FieldErrorItem("requiredDate", "Required date cannot be before request date"));
        }
        if (dto.getQuantity() == null || dto.getQuantity() <= 0) {
            errors.add(new FieldErrorItem("quantity", "Quantity must be greater than zero"));
        }
        if (dto.getEstimatedPrice() == null || dto.getEstimatedPrice().compareTo(BigDecimal.ZERO) < 0) {
            errors.add(new FieldErrorItem("estimatedPrice", "Estimated price cannot be negative"));
        }
        if (!errors.isEmpty()) {
            throw new BusinessRuleException("Purchase requisition validation failed.", errors);
        }
    }

    private void validateTransition(RequisitionStatus current, RequisitionStatus next) {
        Set<RequisitionStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(current, Set.of());
        if (!allowed.contains(next)) {
            throw new BusinessRuleException(String.format(
                    "Illegal requisition status transition: %s -> %s. Allowed next statuses: %s.",
                    current, next, allowed.isEmpty() ? "none" : allowed
            ));
        }
    }

    private void enforceRequesterOwnership(PurchaseRequisition req) {
        AppUser current = SecurityUtils.getCurrentUser().orElse(null);
        if (current != null && current.getRole() == UserRole.REQUESTER) {
            boolean owns = req.getRequestedBy() != null
                    && req.getRequestedBy().trim().equalsIgnoreCase(current.getFullName().trim());
            if (!owns) {
                throw new AuthException(HttpStatus.FORBIDDEN, "You can only access your own requisitions.");
            }
        }
    }

    private void enforceTransitionRole(RequisitionStatus current, RequisitionStatus next) {
        AppUser user = SecurityUtils.getCurrentUser().orElse(null);
        if (user == null || user.getRole() == UserRole.ADMIN) {
            return;
        }
        if (user.getRole() == UserRole.REQUESTER) {
            boolean ok = current == RequisitionStatus.DRAFT
                    && (next == RequisitionStatus.SUBMITTED || next == RequisitionStatus.CANCELLED);
            if (!ok) {
                throw new AuthException(HttpStatus.FORBIDDEN, "Requesters can only submit or cancel their own DRAFT requisitions.");
            }
        } else if (user.getRole() == UserRole.MANAGER) {
            boolean ok = next == RequisitionStatus.APPROVED
                    || next == RequisitionStatus.REJECTED
                    || next == RequisitionStatus.CLOSED
                    || next == RequisitionStatus.CANCELLED;
            if (!ok) {
                throw new AuthException(HttpStatus.FORBIDDEN, "Managers can approve, reject, close, or cancel requisitions.");
            }
        } else {
            throw new AuthException(HttpStatus.FORBIDDEN, "Your role cannot change requisition status.");
        }
    }

    private void applyFields(PurchaseRequisition req, RequisitionDto dto, String requestNumber) {
        req.setRequestNumber(requestNumber);
        req.setRequestDate(dto.getRequestDate());
        req.setRequiredDate(dto.getRequiredDate());
        req.setDepartment(dto.getDepartment().trim());
        req.setRequestedBy(dto.getRequestedBy().trim());
        req.setRemarks(dto.getRemarks() == null ? null : dto.getRemarks().trim());
        req.setItemDescription(dto.getItemDescription().trim());
        req.setQuantity(dto.getQuantity());
        req.setEstimatedPrice(dto.getEstimatedPrice());

        if (dto.getProductId() != null) {
            Product product = productService.findOrThrow(dto.getProductId());
            req.setProduct(product);
        } else {
            req.setProduct(null);
        }
    }

    private RequisitionStatus parseStatus(String raw) {
        try {
            return RequisitionStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("Invalid requisition status: " + raw + ".");
        }
    }

    public RequisitionDto toDto(PurchaseRequisition r) {
        RequisitionDto dto = new RequisitionDto();
        dto.setRequisitionId(r.getRequisitionId());
        dto.setRequestNumber(r.getRequestNumber());
        dto.setRequestDate(r.getRequestDate());
        dto.setRequiredDate(r.getRequiredDate());
        dto.setDepartment(r.getDepartment());
        dto.setRequestedBy(r.getRequestedBy());
        dto.setStatus(r.getStatus());
        dto.setRemarks(r.getRemarks());
        if (r.getProduct() != null) {
            dto.setProductId(r.getProduct().getProductId());
            dto.setProductName(r.getProduct().getProductName());
            dto.setProductSku(r.getProduct().getSku());
        }
        dto.setItemDescription(r.getItemDescription());
        dto.setQuantity(r.getQuantity());
        dto.setEstimatedPrice(r.getEstimatedPrice());
        dto.setQuotationCount(quotationRepository.countByRequisitionRequisitionId(r.getRequisitionId()));
        dto.setPurchaseOrderCount(purchaseOrderRepository.countByRequisitionRequisitionId(r.getRequisitionId()));
        return dto;
    }
}
