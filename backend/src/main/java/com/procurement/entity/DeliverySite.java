package com.procurement.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "delivery_site", indexes = {
        @Index(name = "idx_delivery_site_state", columnList = "state")
})
public class DeliverySite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "delivery_site_id")
    private Long deliverySiteId;

    @Column(name = "name", nullable = false, unique = true, length = 150)
    private String name;

    @Column(name = "city", nullable = false, length = 100)
    private String city;

    @Column(name = "state", nullable = false, length = 100)
    private String state;

    @Column(name = "latitude", nullable = false)
    private Double latitude;

    @Column(name = "longitude", nullable = false)
    private Double longitude;

    public Long getDeliverySiteId() { return deliverySiteId; }
    public void setDeliverySiteId(Long deliverySiteId) { this.deliverySiteId = deliverySiteId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
}
