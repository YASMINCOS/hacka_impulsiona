package com.saude.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;

@Entity
@Table(name = "alertas")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Alerta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id")
    private Paciente paciente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sinal_vital_id")
    private SinalVital sinalVitalOrigem;

    @Column(name = "timestamp", nullable = false)
    private LocalDateTime timestamp;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_alerta", nullable = false)
    private TipoAlerta tipoAlerta;

    @Enumerated(EnumType.STRING)
    @Column(name = "severidade", nullable = false)
    private Severidade severidade;

    @Column(name = "mensagem", length = 1000)
    private String mensagem;

    /** Sugestão clínica gerada pelo sistema */
    @Column(name = "sugestao_clinica", length = 2000)
    private String sugestaoClinica;

    /** Score NEWS2 que gerou o alerta */
    @Column(name = "news2_score")
    private Integer news2Score;

    /** Se o alerta foi reconhecido pela equipe */
    @Column(name = "reconhecido")
    private Boolean reconhecido;

    @Column(name = "reconhecido_por")
    private String reconhecidoPor;

    @Column(name = "reconhecido_em")
    private LocalDateTime reconhecidoEm;

    /** Se o alerta foi enviado via WebSocket */
    @Column(name = "push_enviado")
    private Boolean pushEnviado;

    @PrePersist
    public void prePersist() {
        if (timestamp == null) timestamp = LocalDateTime.now();
        if (reconhecido == null) reconhecido = false;
        if (pushEnviado == null) pushEnviado = false;
    }

    public enum TipoAlerta {
        NEWS2_AMBER,
        NEWS2_RED,
        NEWS2_CRITICAL,
        QUEDA_DETECTADA,
        DESMAIO_SUSPEITO,
        SPO2_CRITICO,
        FC_CRITICA,
        PA_CRITICA,
        TEMPERATURA_CRITICA,
        CONSCIENCIA_ALTERADA,
        DETERIORACAO_RAPIDA
    }

    public enum Severidade {
        INFO, AVISO, URGENTE, EMERGENCIA
    }
}
