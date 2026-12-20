package com.procurement.service;

import com.procurement.dto.FieldErrorItem;
import com.procurement.dto.PageResponse;
import com.procurement.dto.ProductDto;
import com.procurement.entity.Product;
import com.procurement.exception.BusinessRuleException;
import com.procurement.exception.ConflictException;
import com.procurement.exception.ResourceNotFoundException;
import com.procurement.repository.ProductRepository;
import com.procurement.repository.PurchaseRequisitionRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class ProductService {

    private static final Set<String> ALLOWED_SORTS = Set.of(
            "productId", "sku", "productName", "unit", "standardPrice", "active"
    );

    private final ProductRepository productRepository;
    private final PurchaseRequisitionRepository requisitionRepository;

    public ProductService(ProductRepository productRepository,
                          PurchaseRequisitionRepository requisitionRepository) {
        this.productRepository = productRepository;
        this.requisitionRepository = requisitionRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductDto> list(String search, String status, int page, int size, String sort) {
        Pageable pageable = ServiceUtils.buildPageable(page, size, sort, "productId", ALLOWED_SORTS);

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("sku")), pattern),
                        cb.like(cb.lower(root.get("productName")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("unit")), pattern)
                ));
            }
            if (status != null && !status.isBlank()) {
                String norm = status.trim().toUpperCase();
                if ("ACTIVE".equals(norm) || "TRUE".equals(norm)) {
                    predicates.add(cb.isTrue(root.get("active")));
                } else if ("INACTIVE".equals(norm) || "FALSE".equals(norm)) {
                    predicates.add(cb.isFalse(root.get("active")));
                } else {
                    throw new BusinessRuleException("Invalid product status filter: " + status + ". Allowed values: ACTIVE, INACTIVE.");
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Product> result = productRepository.findAll(spec, pageable);
        List<ProductDto> content = result.getContent().stream().map(this::toDto).toList();
        return new PageResponse<>(
                content, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages(),
                result.isFirst(), result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public ProductDto getById(Long id) {
        return toDto(findOrThrow(id));
    }

    @Transactional
    public ProductDto create(ProductDto dto) {
        String sku = dto.getSku().trim();
        if (productRepository.existsBySkuIgnoreCase(sku)) {
            throw new ConflictException("Product SKU '" + sku + "' already exists.");
        }
        validatePrice(dto.getStandardPrice());

        Product product = new Product();
        applyFields(product, dto, sku);
        return toDto(productRepository.save(product));
    }

    @Transactional
    public ProductDto update(Long id, ProductDto dto) {
        Product product = findOrThrow(id);
        String sku = dto.getSku().trim();
        if (productRepository.existsBySkuIgnoreCaseAndProductIdNot(sku, id)) {
            throw new ConflictException("Product SKU '" + sku + "' already exists.");
        }
        validatePrice(dto.getStandardPrice());

        applyFields(product, dto, sku);
        return toDto(productRepository.save(product));
    }

    @Transactional
    public void delete(Long id) {
        Product product = findOrThrow(id);
        long refCount = requisitionRepository.countByProductProductId(id);
        if (refCount > 0) {
            throw new ConflictException(String.format(
                    "Product cannot be deleted because it is referenced by %d purchase requisition(s). Mark it inactive instead.",
                    refCount
            ));
        }
        productRepository.delete(product);
    }

    Product findOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }

    private void validatePrice(BigDecimal price) {
        if (price == null || price.compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessRuleException("Standard price cannot be negative.",
                    List.of(new FieldErrorItem("standardPrice", "Standard price must be zero or greater")));
        }
    }

    private void applyFields(Product product, ProductDto dto, String sku) {
        product.setSku(sku);
        product.setProductName(dto.getProductName().trim());
        product.setDescription(dto.getDescription() == null ? null : dto.getDescription().trim());
        product.setUnit(dto.getUnit().trim());
        product.setStandardPrice(dto.getStandardPrice());
        product.setActive(dto.getActive() == null ? Boolean.TRUE : dto.getActive());
    }

    private ProductDto toDto(Product p) {
        ProductDto dto = new ProductDto();
        dto.setProductId(p.getProductId());
        dto.setSku(p.getSku());
        dto.setProductName(p.getProductName());
        dto.setDescription(p.getDescription());
        dto.setUnit(p.getUnit());
        dto.setStandardPrice(p.getStandardPrice());
        dto.setActive(p.getActive());
        return dto;
    }
}
