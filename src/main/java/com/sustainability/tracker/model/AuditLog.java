package com.sustainability.tracker.model;

import javax.persistence.*;

@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 50)
    private String date;

    @Column(nullable = false)
    private Long timestamp;

    @Column(nullable = false)
    private Double transport;

    @Column(nullable = false)
    private Double energy;

    @Column(nullable = false)
    private Double diet;

    @Column(nullable = false)
    private Double waste;

    @Column(nullable = false)
    private Double total;

    // Constructors
    public AuditLog() {}

    public AuditLog(User user, String date, Long timestamp, Double transport, Double energy, Double diet, Double waste, Double total) {
        this.user = user;
        this.date = date;
        this.timestamp = timestamp;
        this.transport = transport;
        this.energy = energy;
        this.diet = diet;
        this.waste = waste;
        this.total = total;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public Long getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(Long timestamp) {
        this.timestamp = timestamp;
    }

    public Double getTransport() {
        return transport;
    }

    public void setTransport(Double transport) {
        this.transport = transport;
    }

    public Double getEnergy() {
        return energy;
    }

    public void setEnergy(Double energy) {
        this.energy = energy;
    }

    public Double getDiet() {
        return diet;
    }

    public void setDiet(Double diet) {
        this.diet = diet;
    }

    public Double getWaste() {
        return waste;
    }

    public void setWaste(Double waste) {
        this.waste = waste;
    }

    public Double getTotal() {
        return total;
    }

    public void setTotal(Double total) {
        this.total = total;
    }
}
