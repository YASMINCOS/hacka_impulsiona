package com.saude.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Payload para cadastrar uma nova pulseira no sistema.
 */
public record CadastroPulseiraRequest(

    /**
     * Código único da pulseira. Deve ser EXATAMENTE o mesmo valor
     * que o firmware do ESP32 envia no campo "deviceId".
     * Ex: "PULSEIRA-001" ou MAC address "AA:BB:CC:DD:EE:FF"
     */
    @NotBlank String codigo,

    /** Descrição opcional para identificação física */
    String descricao
) {}
