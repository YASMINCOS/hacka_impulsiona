package com.saude.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;

/**
 * Registro de sinais vitais recebidos da pulseira IoT.
 * Armazena o score NEWS2 calculado automaticamente e flag de queda/desmaio.
 */
@Entity
@Table(name = "sinais_vitais", indexes = {
    @Index(name = "idx_sv_paciente_ts", columnList = "paciente_id, timestamp DESC"),
    @Index(name = "idx_sv_device", columnList = "device_id")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SinalVital {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id")
    private Paciente paciente;

    @Column(name = "device_id")
    private String deviceId;

    @Column(name = "timestamp", nullable = false)
    private LocalDateTime timestamp;

    // ─── Sinais medidos pela pulseira ───────────────────────────────────────

    /** Frequência respiratória (respirações/min) */
    @Column(name = "freq_respiratoria")
    private Integer freqRespiratoria;

    /** SpO2 - saturação de oxigênio (%) */
    @Column(name = "spo2")
    private Double spo2;

    /** Se está usando O2 suplementar */
    @Column(name = "suplemento_o2")
    private Boolean suplementoO2;

    /** Pressão arterial sistólica (mmHg) */
    @Column(name = "pas")
    private Integer pas;

    /** Pressão arterial diastólica (mmHg) */
    @Column(name = "pad")
    private Integer pad;

    /** Frequência cardíaca (bpm) */
    @Column(name = "freq_cardiaca")
    private Integer freqCardiaca;

    /** Temperatura corporal (°C) */
    @Column(name = "temperatura")
    private Double temperatura;

    /** Nível de consciência: A=Alert, C=Confusion, V=Voice, P=Pain, U=Unresponsive */
    @Column(name = "nivel_consciencia")
    private String nivelConsciencia;

    // ─── Sensor de queda / deterioração brusca ──────────────────────────────

    /** Magnitude da aceleração brusca detectada pelo acelerômetro (m/s²) */
    @Column(name = "aceleracao_queda")
    private Double aceleracaoQueda;

    /** Flag: queda ou desmaio detectado */
    @Column(name = "queda_detectada")
    private Boolean quedaDetectada;

    // ─── Score calculado pelo backend ───────────────────────────────────────

    /** Score NEWS2 calculado (0-20) */
    @Column(name = "news2_score")
    private Integer news2Score;

    /** Nível de risco derivado do NEWS2 */
    @Enumerated(EnumType.STRING)
    @Column(name = "nivel_risco")
    private NivelRisco nivelRisco;

    @PrePersist
    public void prePersist() {
        if (timestamp == null) timestamp = LocalDateTime.now();
        if (suplementoO2 == null) suplementoO2 = false;
        if (quedaDetectada == null) quedaDetectada = false;
    }

    public enum NivelRisco {
        BAIXO_VERDE,   // NEWS2 1-4
        MEDIO_AMARELO, // NEWS2 5-6 ou ≥3 em parâmetro único
        ALTO_LARANJA,  // NEWS2 7+
        CRITICO_VERMELHO, // NEWS2 7+ + instabilidade
        QUEDA_EMERGENCIA   // queda/desmaio detectado
    }
}
