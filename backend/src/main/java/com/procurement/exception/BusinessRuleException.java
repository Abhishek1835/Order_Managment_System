package com.procurement.exception;

import com.procurement.dto.FieldErrorItem;
import java.util.Collections;
import java.util.List;

public class BusinessRuleException extends RuntimeException {
    private final List<FieldErrorItem> fieldErrors;

    public BusinessRuleException(String message) {
        super(message);
        this.fieldErrors = Collections.emptyList();
    }

    public BusinessRuleException(String message, List<FieldErrorItem> fieldErrors) {
        super(message);
        this.fieldErrors = fieldErrors == null ? Collections.emptyList() : fieldErrors;
    }

    public List<FieldErrorItem> getFieldErrors() {
        return fieldErrors;
    }
}
