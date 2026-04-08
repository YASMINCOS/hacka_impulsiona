package com.saude.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import java.time.LocalDateTime;

/**
 * Usuário do sistema (médico, enfermeiro, técnico).
 * Responsável por cadastrar pacientes e vincular pulseiras na triagem.
 */
@Entity
@Table(name = "usuarios")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nome", nullable = false)
    private String nome;

    /** Login único (ex: e-mail ou CPF) */
    @Column(name = "login", nullable = false, unique = true)
    private String login;

    /** Senha (em produção: usar BCrypt) */
    @Column(name = "senha", nullable = false)
    private String senha;

    /** Registro profissional: CRM para médicos, COREN para enfermeiros */
    @Column(name = "registro_profissional", unique = true)
    private String registroProfissional;

    @Enumerated(EnumType.STRING)
    @Column(name = "perfil", nullable = false)
    private PerfilUsuario perfil;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private StatusUsuario status;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) status = StatusUsuario.ATIVO;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum PerfilUsuario {
        MEDICO,
        ENFERMEIRO,
        TECNICO_ENFERMAGEM,
        ADMIN
    }

    public enum StatusUsuario {
        ATIVO,
        INATIVO
    }
}
