package com.saude.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "triagens")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Triagem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    @Column(name = "data_triagem", nullable = false)
    private LocalDateTime dataTriagem;

    /** Queixa principal relatada pelo paciente */
    @Column(name = "queixa_principal", length = 500)
    private String queixaPrincipal;

    /** Classificação de risco Manchester / ESI */
    @Enumerated(EnumType.STRING)
    @Column(name = "classificacao_manchester")
    private ClassificacaoManchester classificacaoManchester;

    // Sinais vitais iniciais aferidos na triagem
    @Column(name = "pa_inicial")
    private String paInicial;

    @Column(name = "fc_inicial")
    private Integer fcInicial;

    @Column(name = "fr_inicial")
    private Integer frInicial;

    @Column(name = "temp_inicial")
    private Double tempInicial;

    @Column(name = "spo2_inicial")
    private Double spo2Inicial;

    @Column(name = "glicemia_capilar")
    private Double glicemiaCapilar;

    @Column(name = "peso_kg")
    private Double pesoKg;

    @Column(name = "altura_cm")
    private Double alturaCm;

    /** Escala de dor (0-10) */
    @Column(name = "escala_dor")
    private Integer escalaDor;

    /** Alergias conhecidas */
    @Column(name = "alergias", length = 500)
    private String alergias;

    /** Medicamentos em uso contínuo */
    @Column(name = "medicamentos_uso", length = 1000)
    private String medicamentosUso;

    /** Comorbidades relevantes */
    @Column(name = "comorbidades", length = 500)
    private String comorbidades;

    /** Exames solicitados na triagem (JSON ou texto livre) */
    @Column(name = "exames_solicitados", length = 2000)
    private String examesSolicitados;

    /** Exames com resultado disponível (JSON) */
    @Column(name = "resultados_exames", length = 5000)
    private String resultadosExames;

    /** Responsável pela triagem */
    @Column(name = "enfermeiro_responsavel")
    private String enfermeiroResponsavel;

    /** ID do recurso FHIR Encounter para este atendimento */
    @Column(name = "fhir_encounter_id")
    private String fhirEncounterId;

    public enum ClassificacaoManchester {
        VERMELHO,   // Emergência - imediato
        LARANJA,    // Muito urgente - 10 min
        AMARELO,    // Urgente - 60 min
        VERDE,      // Pouco urgente - 120 min
        AZUL        // Não urgente - 240 min
    }
}
