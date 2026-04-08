package com.saude.controller;

import com.saude.dto.SinalVitalRequest;
import com.saude.model.SinalVital;
import com.saude.service.SinalVitalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Controller que recebe dados da pulseira IoT e serve o histórico de sinais vitais.
 *
 * Endpoints:
 *   POST /api/sinais-vitais           → recebe leitura da pulseira
 *   GET  /api/sinais-vitais/painel    → últimas leituras por paciente (para o painel)
 *   GET  /api/sinais-vitais/{pacienteId}/historico → histórico de um paciente
 */
@RestController
@RequestMapping("/api/sinais-vitais")
@RequiredArgsConstructor
public class SinalVitalController {

    private final SinalVitalService sinalVitalService;

    /**
     * Endpoint principal: pulseira IoT faz POST aqui a cada leitura.
     *
     * Exemplo de payload da pulseira:
     * {
     *   "deviceId": "PULSEIRA-001",
     *   "freqRespiratoria": 18,
     *   "spo2": 96.5,
     *   "suplementoO2": false,
     *   "pas": 120,
     *   "pad": 80,
     *   "freqCardiaca": 75,
     *   "temperatura": 36.8,
     *   "nivelConsciencia": "A",
     *   "aceleracaoQueda": 2.1,
     *   "quedaFlag": false
     * }
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> receberLeitura(
            @Valid @RequestBody SinalVitalRequest req) {

        SinalVital sv = sinalVitalService.processarLeitura(req);

        return ResponseEntity.ok(Map.of(
                "status", "processado",
                "sinalVitalId", sv.getId(),
                "news2Score", sv.getNews2Score(),
                "nivelRisco", sv.getNivelRisco().name(),
                "quedaDetectada", sv.getQuedaDetectada(),
                "timestamp", sv.getTimestamp().toString()
        ));
    }

    /**
     * Retorna a última leitura de cada paciente.
     * Usado pelo painel para renderizar os cards de monitoramento.
     */
    @GetMapping("/painel")
    public ResponseEntity<List<SinalVital>> painel() {
        return ResponseEntity.ok(sinalVitalService.buscarUltimasLeiturasPorPaciente());
    }

    /**
     * Histórico de sinais vitais de um paciente (padrão: últimas 24h).
     */
    @GetMapping("/{pacienteId}/historico")
    public ResponseEntity<List<SinalVital>> historico(
            @PathVariable Long pacienteId,
            @RequestParam(defaultValue = "24") int horas) {

        return ResponseEntity.ok(sinalVitalService.historico(pacienteId, horas));
    }
}
