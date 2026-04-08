package com.saude.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;


public record SinalVitalRequest(

    /** ID único da pulseira (ex: "PULSEIRA-001", MAC address) */
    @NotBlank String deviceId,

    /** Timestamp da leitura (ISO-8601). Se null, usa hora do servidor. */
    LocalDateTime timestamp,

    /** Frequência respiratória (resp/min) */
    Integer freqRespiratoria,

    /** Saturação de oxigênio SpO2 (%) */
    Double spo2,

    /** Está usando O2 suplementar? */
    Boolean suplementoO2,

    /** Pressão arterial sistólica (mmHg) */
    Integer pas,

    /** Pressão arterial diastólica (mmHg) */
    Integer pad,

    /** Frequência cardíaca (bpm) */
    Integer freqCardiaca,

    /** Temperatura corporal (°C) */
    Double temperatura,

    /** Nível de consciência ACVPU: A, C, V, P, U */
    String nivelConsciencia,

    /** Magnitude da aceleração brusca (m/s²) - sensor de queda */
    Double aceleracaoQueda,

    /** Flag explícita de queda detectada pelo firmware da pulseira */
    Boolean quedaFlag
) {}
