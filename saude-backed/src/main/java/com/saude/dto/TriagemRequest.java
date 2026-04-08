package com.saude.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TriagemRequest(

    @NotNull Long pacienteId,

    @NotBlank String queixaPrincipal,

    String classificacaoManchester, // VERMELHO, LARANJA, AMARELO, VERDE, AZUL

    String paInicial,
    Integer fcInicial,
    Integer frInicial,
    Double tempInicial,
    Double spo2Inicial,
    Double glicemiaCapilar,
    Double pesoKg,
    Double alturaCm,
    Integer escalaDor,

    String alergias,
    String medicamentosUso,
    String comorbidades,
    String examesSolicitados,
    String resultadosExames,
    String enfermeiroResponsavel,
    String fhirEncounterId
) {}
