package com.saude.controller;

import com.saude.dto.CadastroPulseiraRequest;
import com.saude.dto.VincularPulseiraRequest;
import com.saude.model.Pulseira;
import com.saude.service.PulseiraService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoints de gestão de pulseiras IoT.
 *
 *  POST   /api/pulseiras                       → cadastrar nova pulseira
 *  GET    /api/pulseiras                       → listar todas
 *  GET    /api/pulseiras/disponiveis           → listar pulseiras livres
 *  GET    /api/pulseiras/{codigo}              → buscar por código
 *  POST   /api/pulseiras/vincular              → vincular ao paciente (triagem)
 *  PATCH  /api/pulseiras/{id}/desvincular      → soltar pulseira (alta/troca)
 */
@RestController
@RequestMapping("/api/pulseiras")
@RequiredArgsConstructor
public class PulseiraController {

    private final PulseiraService pulseiraService;

    /** Cadastra uma nova pulseira no sistema */
    @PostMapping
    public ResponseEntity<Pulseira> cadastrar(@Valid @RequestBody CadastroPulseiraRequest req) {
        return ResponseEntity.ok(pulseiraService.cadastrar(req));
    }

    /** Lista todas as pulseiras */
    @GetMapping
    public ResponseEntity<List<Pulseira>> listarTodas() {
        return ResponseEntity.ok(pulseiraService.listarTodas());
    }

    /** Lista apenas pulseiras disponíveis (status = DISPONIVEL) */
    @GetMapping("/disponiveis")
    public ResponseEntity<List<Pulseira>> listarDisponiveis() {
        return ResponseEntity.ok(pulseiraService.listarDisponiveis());
    }

    /** Busca uma pulseira pelo código (ex: "PULSEIRA-001") */
    @GetMapping("/{codigo}")
    public ResponseEntity<Pulseira> buscarPorCodigo(@PathVariable String codigo) {
        try {
            return ResponseEntity.ok(pulseiraService.buscarPorCodigo(codigo));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Vincula uma pulseira a um paciente na triagem.
     *
     * O médico pode:
     *  a) Digitar o código manualmente → frontend envia { codigoPulseira: "PULSEIRA-001", pacienteId: 1 }
     *  b) Ler o QR Code da pulseira   → app decodifica o QR e preenche codigoPulseira automaticamente
     *
     * Ambos chegam aqui da mesma forma.
     *
     * Exemplo de payload:
     * {
     *   "pacienteId": 1,
     *   "codigoPulseira": "PULSEIRA-001",
     *   "vinculadoPor": "CRM-12345"
     * }
     */
    @PostMapping("/vincular")
    public ResponseEntity<?> vincular(@Valid @RequestBody VincularPulseiraRequest req) {
        try {
            Pulseira pulseira = pulseiraService.vincularAoPaciente(req);
            return ResponseEntity.ok(pulseira);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * Desvincula a pulseira do paciente (alta hospitalar, troca, etc.)
     */
    @PatchMapping("/{id}/desvincular")
    public ResponseEntity<?> desvincular(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(pulseiraService.desvincular(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
