package com.procurement.config;

import com.procurement.entity.DeliverySite;
import com.procurement.entity.PurchaseOrder;
import com.procurement.entity.Supplier;
import com.procurement.repository.DeliverySiteRepository;
import com.procurement.repository.PurchaseOrderRepository;
import com.procurement.repository.SupplierRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Component
@Profile("dev")
public class DevLocationSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevLocationSeeder.class);

    private record Loc(String state, double lat, double lng) {}

    private static final Map<String, Loc> SUPPLIER_COORDS = Map.ofEntries(
            Map.entry("SUP-001", new Loc("Maharashtra",    18.5204, 73.8567)),
            Map.entry("SUP-002", new Loc("Karnataka",      12.9716, 77.5946)),
            Map.entry("SUP-003", new Loc("Maharashtra",    18.7606, 73.8636)),
            Map.entry("SUP-004", new Loc("Delhi",          28.5355, 77.2720)),
            Map.entry("SUP-005", new Loc("Tamil Nadu",     13.1143, 80.1548)),
            Map.entry("SUP-006", new Loc("Kerala",          9.9312, 76.2673)),
            Map.entry("SUP-007", new Loc("Telangana",      17.4600, 78.4483)),
            Map.entry("SUP-008", new Loc("Gujarat",        22.9560, 72.6250)),
            Map.entry("SUP-009", new Loc("Maharashtra",    18.5089, 73.9259)),
            Map.entry("SUP-010", new Loc("Uttar Pradesh",  28.5355, 77.3910)),
            Map.entry("SUP-011", new Loc("Karnataka",      12.8167, 77.6950)),
            Map.entry("SUP-012", new Loc("Maharashtra",    19.8397, 75.2498)),
            Map.entry("SUP-013", new Loc("Gujarat",        23.0707, 72.6819)),
            Map.entry("SUP-014", new Loc("West Bengal",    22.5726, 88.4339)),
            Map.entry("SUP-015", new Loc("Punjab",         30.9010, 75.8573)),
            Map.entry("SUP-016", new Loc("Rajasthan",      26.9124, 75.7873)),
            Map.entry("SUP-017", new Loc("Andhra Pradesh", 17.6868, 83.2185)),
            Map.entry("SUP-018", new Loc("Odisha",         20.2961, 85.8245)),
            Map.entry("SUP-019", new Loc("Madhya Pradesh", 22.6139, 75.6946)),
            Map.entry("SUP-020", new Loc("Haryana",        28.3563, 76.9370))
    );

    private final DeliverySiteRepository siteRepo;
    private final SupplierRepository supplierRepo;
    private final PurchaseOrderRepository poRepo;

    public DevLocationSeeder(DeliverySiteRepository siteRepo,
                             SupplierRepository supplierRepo,
                             PurchaseOrderRepository poRepo) {
        this.siteRepo = siteRepo;
        this.supplierRepo = supplierRepo;
        this.poRepo = poRepo;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (siteRepo.count() == 0) {
            seedSite("Pune Heavy Fabrication Plant",    "Pune",      "Maharashtra",   18.5204, 73.8567);
            seedSite("Bengaluru Assembly Hub",          "Bengaluru", "Karnataka",     12.9716, 77.5946);
            seedSite("Chennai Tooling & Press Plant",   "Chennai",   "Tamil Nadu",    13.0827, 80.2707);
            seedSite("Ahmedabad Packaging & Logistics", "Ahmedabad", "Gujarat",       23.0225, 72.5714);
            seedSite("Noida Automation Center",         "Noida",     "Uttar Pradesh", 28.5355, 77.3910);
            log.info("Seeded 5 receiving plant delivery sites");
        }

        List<Supplier> suppliers = supplierRepo.findAll();
        int updatedSuppliers = 0;
        for (Supplier s : suppliers) {
            if (s.getState() == null || s.getLatitude() == null || s.getLongitude() == null) {
                Loc loc = SUPPLIER_COORDS.get(s.getSupplierCode());
                if (loc != null) {
                    s.setState(loc.state());
                    s.setLatitude(loc.lat());
                    s.setLongitude(loc.lng());
                    supplierRepo.save(s);
                    updatedSuppliers++;
                }
            }
        }
        if (updatedSuppliers > 0) {
            log.info("Backfilled geo coordinates for {} supplier(s)", updatedSuppliers);
        }

        List<DeliverySite> sites = siteRepo.findAllByOrderByNameAsc();
        if (!sites.isEmpty()) {
            List<PurchaseOrder> pos = poRepo.findAll();
            int updatedPos = 0;
            for (PurchaseOrder po : pos) {
                if (po.getDeliverySite() == null) {
                    int idx = (int) (Math.abs(po.getPurchaseOrderId()) % sites.size());
                    po.setDeliverySite(sites.get(idx));
                    poRepo.save(po);
                    updatedPos++;
                }
            }
            if (updatedPos > 0) {
                log.info("Backfilled delivery sites for {} purchase order(s)", updatedPos);
            }
        }
    }

    private void seedSite(String name, String city, String state, double lat, double lng) {
        DeliverySite site = new DeliverySite();
        site.setName(name);
        site.setCity(city);
        site.setState(state);
        site.setLatitude(lat);
        site.setLongitude(lng);
        siteRepo.save(site);
    }
}
