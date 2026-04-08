package com.saude.controller;

import com.saude.model.Alerta;
import com.saude.repository.AlertaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Endpoints de alertas.
 *
 * GET   /api/alertas/ativos           → alertas não reconhecidos (últimas 24h)
 * GET   /api/alertas/{pacienteId}     → alertas de um paciente
 * PATCH /api/alertas/{id}/reconhecer  → marcar alerta como reconhecido
 */
@RestController
@RequestMapping("/api/alertas")
@RequiredArgsConstructor
public class AlertaController {

    private final AlertaRepository alertaRepository;

    @GetMapping("/ativos")
    public ResponseEntity<List<Alerta>> ativos() {
        LocalDateTime desde = LocalDateTime.now().minusHours(24);
        return ResponseEntity.ok(alertaRepository.findAlertasAtivos(desde));
    }

    @GetMapping("/{pacienteId}")
    public ResponseEntity<List<Alerta>> porPaciente(@PathVariable Long pacienteId) {
        return ResponseEntity.ok(alertaRepository.findByPacienteIdOrderByTimestampDesc(pacienteId));
    }

    @PatchMapping("/{id}/reconhecer")
    public ResponseEntity<Alerta> reconhecer(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {

        return alertaRepository.findById(id).map(a -> {
            a.setReconhecido(true);
            a.setReconhecidoPor(body.getOrDefault("usuario", "sistema"));
            a.setReconhecidoEm(LocalDateTime.now());
            return ResponseEntity.ok(alertaRepository.save(a));
        }).orElse(ResponseEntity.notFound().build());
    }
}
