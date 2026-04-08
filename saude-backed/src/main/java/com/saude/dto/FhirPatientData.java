package com.saude.dto;

import java.util.List;

public record FhirPatientData(
    String nome,
    String dataNascimento,
    List<String> comorbidades,
    List<String> medicamentos
) {}
