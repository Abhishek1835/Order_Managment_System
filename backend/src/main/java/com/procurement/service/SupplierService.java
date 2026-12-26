package com.procurement.service;

import com.procurement.dto.PageResponse;
import com.procurement.dto.SupplierDto;
import com.procurement.entity.Supplier;
import com.procurement.entity.SupplierStatus;
import com.procurement.exception.BusinessRuleException;
import com.procurement.exception.ConflictException;
import com.procurement.exception.ResourceNotFoundException;
import com.procurement.repository.PurchaseOrderRepository;
import com.procurement.repository.QuotationRepository;
import com.procurement.repository.SupplierRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class SupplierService {

    private static final Set<String> ALLOWED_SORTS = Set.of(
            "supplierId", "supplierCode", "companyName", "contactPerson", "city", "status"
    );

    private final SupplierRepository supplierRepository;
    private final QuotationRepository quotationRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;

    public SupplierService(SupplierRepository supplierRepository,
                           QuotationRepository quotationRepository,
                           PurchaseOrderRepository purchaseOrderRepository) {
        this.supplierRepository = supplierRepository;
        this.quotationRepository = quotationRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<SupplierDto> list(String search, String status, int page, int size, String sort) {
        Pageable pageable = ServiceUtils.buildPageable(page, size, sort, "supplierId", ALLOWED_SORTS);

        Specification<Supplier> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("supplierCode")), pattern),
                        cb.like(cb.lower(root.get("companyName")), pattern),
                        cb.like(cb.lower(root.get("contactPerson")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern),
                        cb.like(cb.lower(root.get("city")), pattern)
                ));
            }
            if (status != null && !status.isBlank()) {
                SupplierStatus parsed = parseStatus(status);
                predicates.add(cb.equal(root.get("status"), parsed));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Supplier> result = supplierRepository.findAll(spec, pageable);
        List<SupplierDto> content = result.getContent().stream().map(this::toDto).toList();
        return new PageResponse<>(
                content, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages(),
                result.isFirst(), result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public SupplierDto getById(Long id) {
        return toDto(findOrThrow(id));
    }

    @Transactional
    public SupplierDto create(SupplierDto dto) {
        String code = dto.getSupplierCode().trim();
        if (supplierRepository.existsBySupplierCodeIgnoreCase(code)) {
            throw new ConflictException("Supplier code '" + code + "' already exists.");
        }

        Supplier supplier = new Supplier();
        applyFields(supplier, dto, code);
        Supplier saved = supplierRepository.save(supplier);
        return toDto(saved);
    }

    @Transactional
    public SupplierDto update(Long id, SupplierDto dto) {
        Supplier supplier = findOrThrow(id);
        String code = dto.getSupplierCode().trim();
        if (supplierRepository.existsBySupplierCodeIgnoreCaseAndSupplierIdNot(code, id)) {
            throw new ConflictException("Supplier code '" + code + "' already exists.");
        }

        applyFields(supplier, dto, code);
        Supplier saved = supplierRepository.save(supplier);
        return toDto(saved);
    }

    @Transactional
    public void delete(Long id) {
        Supplier supplier = findOrThrow(id);
        long quoteCount = quotationRepository.countBySupplierSupplierId(id);
        long poCount = purchaseOrderRepository.countBySupplierSupplierId(id);
        if (quoteCount > 0 || poCount > 0) {
            throw new ConflictException(String.format(
                    "Supplier cannot be deleted because it is referenced by %d quotation(s) and %d purchase order(s). Deactivate it instead.",
                    quoteCount, poCount
            ));
        }
        supplierRepository.delete(supplier);
    }

    Supplier findOrThrow(Long id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
    }

    private void applyFields(Supplier supplier, SupplierDto dto, String code) {
        supplier.setSupplierCode(code);
        supplier.setCompanyName(dto.getCompanyName().trim());
        supplier.setContactPerson(dto.getContactPerson().trim());
        supplier.setEmail(dto.getEmail().trim());
        supplier.setPhone(dto.getPhone().trim());
        supplier.setAddress(dto.getAddress().trim());
        supplier.setCity(dto.getCity().trim());
        supplier.setState(dto.getState() == null ? null : dto.getState().trim());
        supplier.setLatitude(dto.getLatitude());
        supplier.setLongitude(dto.getLongitude());
        supplier.setStatus(dto.getStatus() == null ? SupplierStatus.ACTIVE : dto.getStatus());
    }

    private SupplierStatus parseStatus(String raw) {
        try {
            return SupplierStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("Invalid supplier status: " + raw + ". Allowed values: ACTIVE, INACTIVE.");
        }
    }

    private SupplierDto toDto(Supplier s) {
        SupplierDto dto = new SupplierDto();
        dto.setSupplierId(s.getSupplierId());
        dto.setSupplierCode(s.getSupplierCode());
        dto.setCompanyName(s.getCompanyName());
        dto.setContactPerson(s.getContactPerson());
        dto.setEmail(s.getEmail());
        dto.setPhone(s.getPhone());
        dto.setAddress(s.getAddress());
        dto.setCity(s.getCity());
        dto.setState(s.getState());
        dto.setLatitude(s.getLatitude());
        dto.setLongitude(s.getLongitude());
        dto.setStatus(s.getStatus());
        dto.setQuotationCount(quotationRepository.countBySupplierSupplierId(s.getSupplierId()));
        dto.setPurchaseOrderCount(purchaseOrderRepository.countBySupplierSupplierId(s.getSupplierId()));
        return dto;
    }
}
