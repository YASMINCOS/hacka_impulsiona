package com.saude.controller;

import com.saude.dto.CadastroUsuarioRequest;
import com.saude.model.Usuario;
import com.saude.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoints de gestão de usuários (médicos, enfermeiros).
 *
 *  POST  /api/usuarios            → cadastrar novo usuário
 *  GET   /api/usuarios            → listar todos
 *  GET   /api/usuarios/{id}       → buscar por ID
 *  PATCH /api/usuarios/{id}/inativar → inativar usuário
 */
@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    /**
     * Cadastra um novo médico ou enfermeiro.
     *
     * Exemplo de payload:
     * {
     *   "nome": "Dr. João Silva",
     *   "login": "joao.silva@hospital.com",
     *   "senha": "senha123",
     *   "registroProfissional": "CRM-12345",
     *   "perfil": "MEDICO"
     * }
     */
    @PostMapping
    public ResponseEntity<?> cadastrar(@Valid @RequestBody CadastroUsuarioRequest req) {
        try {
            return ResponseEntity.ok(usuarioService.cadastrar(req));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping
    public ResponseEntity<List<Usuario>> listarTodos() {
        return ResponseEntity.ok(usuarioService.listarTodos());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Usuario> buscarPorId(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(usuarioService.buscarPorId(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PatchMapping("/{id}/inativar")
    public ResponseEntity<Void> inativar(@PathVariable Long id) {
        try {
            usuarioService.inativar(id);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
