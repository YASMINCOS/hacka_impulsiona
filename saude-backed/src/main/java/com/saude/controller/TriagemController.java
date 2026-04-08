package com.saude.controller;

import com.saude.dto.TriagemRequest;
import com.saude.model.Triagem;
import com.saude.service.TriagemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Endpoints de triagem.
 *
 * POST /api/triagem       → registra nova triagem (enfermeiro na admissão)
 * GET  /api/triagem/{pacienteId} → retorna triagem de um paciente
 */
@RestController
@RequestMapping("/api/triagem")
@RequiredArgsConstructor
public class TriagemController {

    private final TriagemService triagemService;

    @PostMapping
    public ResponseEntity<Triagem> registrar(@Valid @RequestBody TriagemRequest req) {
        return ResponseEntity.ok(triagemService.registrar(req));
    }

    @GetMapping("/{pacienteId}")
    public ResponseEntity<Triagem> buscar(@PathVariable Long pacienteId) {
        try {
            return ResponseEntity.ok(triagemService.buscarPorPaciente(pacienteId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
