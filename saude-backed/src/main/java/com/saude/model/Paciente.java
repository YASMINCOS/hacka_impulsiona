package com.saude.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "pacientes")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Paciente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome;

    @Column(name = "data_nascimento")
    private LocalDateTime dataNascimento;

    private Integer idade;

    private String sexo; // M / F

    @Column(name = "numero_leito")
    private String numeroLeito;

    @Column(name = "ala_hospitalar")
    private String alaHospitalar;

    @Column(name = "device_id", unique = true)
    private String deviceId; // ID da pulseira IoT

    @Enumerated(EnumType.STRING)
    private StatusPaciente status;

    @Column(name = "diagnostico_principal")
    private String diagnosticoPrincipal;

    @Column(name = "data_internacao")
    private LocalDateTime dataInternacao;

    @Column(name = "fhir_patient_id")
    private String fhirPatientId; // ID no servidor FHIR para buscar prontuário

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) status = StatusPaciente.ESTAVEL;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum StatusPaciente {
        ESTAVEL, ATENCAO, CRITICO, ALTA, OBITO
    }
}
