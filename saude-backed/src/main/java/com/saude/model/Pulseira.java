package com.saude.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import java.time.LocalDateTime;

/**
 * Representa uma pulseira IoT do sistema.
 * Pode estar livre (sem paciente vinculado) ou ativa (vinculada a um paciente).
 */
@Entity
@Table(name = "pulseiras")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Pulseira {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Código único da pulseira (ex: "PULSEIRA-001", MAC address do ESP32).
     * É o mesmo valor que o hardware envia no campo "deviceId".
     */
    @Column(name = "codigo", nullable = false, unique = true)
    private String codigo;

    /** Descrição opcional (ex: "Pulseira ESP32 - Lote 01") */
    @Column(name = "descricao")
    private String descricao;

    /** Status operacional da pulseira */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private StatusPulseira status;

    /**
     * Paciente atualmente vinculado a esta pulseira.
     * Null = pulseira disponível.
     */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id")
    private Paciente pacienteVinculado;

    /** Quem realizou a vinculação (ex: CRM/COREN do médico ou enfermeiro) */
    @Column(name = "vinculado_por")
    private String vinculadoPor;

    /** Quando foi vinculada ao paciente atual */
    @Column(name = "data_vinculacao")
    private LocalDateTime dataVinculacao;

    /** Quando foi desvinculada pela última vez */
    @Column(name = "data_desvinculacao")
    private LocalDateTime dataDesvinculacao;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) status = StatusPulseira.DISPONIVEL;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum StatusPulseira {
        DISPONIVEL,  // Pronta para ser vinculada a um paciente
        EM_USO,      // Vinculada a um paciente ativo
        MANUTENCAO,  // Em manutenção / sem bateria
        INATIVA      // Desativada permanentemente
    }
}
