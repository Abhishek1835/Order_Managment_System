package com.procurement.repository;

import com.procurement.entity.DeliverySite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeliverySiteRepository extends JpaRepository<DeliverySite, Long> {
    List<DeliverySite> findAllByOrderByNameAsc();
}
