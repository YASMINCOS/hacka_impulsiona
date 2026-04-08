package com.saude.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Payload para vincular uma pulseira a um paciente durante a triagem.
 *
 * O médico/enfermeiro pode informar o código da pulseira de duas formas:
 *  - digitando manualmente (codigoPulseira)
 *  - lendo via QR Code (o app decodifica e preenche codigoPulseira automaticamente)
 *
 * Ambos os casos chegam aqui da mesma forma — é o frontend que escolhe
 * se o valor vem de um input de texto ou da leitura do QR Code.
 */
public record VincularPulseiraRequest(

    /** ID do paciente que vai receber a pulseira */
    @NotNull Long pacienteId,

    /**
     * Código da pulseira (ex: "PULSEIRA-001").
     * Pode ser digitado manualmente ou escaneado via QR Code.
     */
    String codigoPulseira,

    /**
     * Quem está fazendo a vinculação (ex: CRM ou COREN do profissional).
     * Opcional — para rastreabilidade.
     */
    String vinculadoPor
) {}
