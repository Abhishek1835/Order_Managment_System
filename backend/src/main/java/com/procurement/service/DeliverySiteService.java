package com.procurement.service;

import com.procurement.dto.DeliverySiteDto;
import com.procurement.entity.DeliverySite;
import com.procurement.exception.ResourceNotFoundException;
import com.procurement.repository.DeliverySiteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DeliverySiteService {

    private final DeliverySiteRepository repository;

    public DeliverySiteService(DeliverySiteRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<DeliverySiteDto> listAll() {
        return repository.findAllByOrderByNameAsc().stream()
                .map(this::toDto)
                .toList();
    }

    DeliverySite findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery site not found with id: " + id));
    }

    private DeliverySiteDto toDto(DeliverySite s) {
        return new DeliverySiteDto(s.getDeliverySiteId(), s.getName(), s.getCity(), s.getState(), s.getLatitude(), s.getLongitude());
    }
}
