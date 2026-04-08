package com.saude.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Payload recebido DIRETAMENTE do firmware ESP32 (pulseira física).
 *
 * O Arduino envia:
 *   { "deviceId": "PULSEIRA-001", "bpm": 75, "spo2": 98, "temperature": 36.5 }
 *
 * Este DTO recebe esses campos e o controller os converte para SinalVitalRequest
 * antes de passar para o SinalVitalService, mantendo o restante do sistema intacto.
 */
public record ArduinoPayloadRequest(

    /** ID da pulseira — mesmo valor de deviceId no Paciente */
    @NotBlank String deviceId,

    /** Frequência cardíaca em BPM (campo "bpm" do Arduino) */
    Integer bpm,

    /** Saturação de O2 em % (campo "spo2" do Arduino) */
    Double spo2,

    /** Temperatura corporal em °C (campo "temperature" do Arduino) */
    Double temperature
) {
    /**
     * Converte o payload do Arduino para o formato padrão interno.
     * Campos não medidos pelo hardware ficam null e são ignorados pelo NEWS2.
     */
    public SinalVitalRequest toSinalVitalRequest() {
        return new SinalVitalRequest(
            deviceId,
            null,           // timestamp → SinalVitalService usa LocalDateTime.now()
            null,           // freqRespiratoria → não medida pelo hardware atual
            spo2,           // spo2
            null,           // suplementoO2
            null,           // pas
            null,           // pad
            bpm,            // freqCardiaca ← mapeado de "bpm"
            temperature,    // temperatura ← mapeado de "temperature"
            "A",            // nivelConsciencia → padrão Alert (não medido pelo hardware)
            null,           // aceleracaoQueda → não implementado no hardware atual
            null            // quedaFlag
        );
    }
}
