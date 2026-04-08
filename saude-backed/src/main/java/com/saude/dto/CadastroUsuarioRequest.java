package com.saude.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * Payload para cadastrar um novo usuário (médico ou enfermeiro).
 */
public record CadastroUsuarioRequest(

    @NotBlank String nome,

    /** Login único — pode ser e-mail ou CPF */
    @NotBlank String login,

    @NotBlank String senha,

    /** CRM (médico) ou COREN (enfermeiro) */
    String registroProfissional,

    /** MEDICO, ENFERMEIRO, TECNICO_ENFERMAGEM, ADMIN */
    @NotNull String perfil
) {}
