package com.saude.controller;

import com.saude.dto.ArduinoPayloadRequest;
import com.saude.model.SinalVital;
import com.saude.service.SinalVitalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Endpoint dedicado para receber dados diretamente do firmware ESP32 (pulseira).
 *
 * Por que um controller separado?
 *  - O Arduino envia { "bpm", "spo2", "temperature" }
 *  - O restante do sistema usa { "freqCardiaca", "spo2", "temperatura" }
 *  - Este controller faz o mapeamento sem alterar nada no SinalVitalService
 *
 * No Arduino, alterar a API_URL para:
 *   http://<seu-servidor>:8080/api/arduino/dados
 */
@RestController
@RequestMapping("/api/arduino")
@RequiredArgsConstructor
public class ArduinoController {

    private final SinalVitalService sinalVitalService;

    /**
     * Recebe a leitura do ESP32 e processa normalmente via SinalVitalService.
     *
     * Payload esperado (igual ao que o Arduino já envia hoje):
     * {
     *   "deviceId": "PULSEIRA-001",
     *   "bpm": 75,
     *   "spo2": 98,
     *   "temperature": 36.5
     * }
     *
     * Resposta:
     * {
     *   "status": "processado",
     *   "sinalVitalId": 42,
     *   "news2Score": 1,
     *   "nivelRisco": "BAIXO_VERDE",
     *   "quedaDetectada": false,
     *   "timestamp": "2025-01-01T10:00:00"
     * }
     */
    @PostMapping("/dados")
    public ResponseEntity<Map<String, Object>> receberDadosArduino(
            @Valid @RequestBody ArduinoPayloadRequest req) {

        SinalVital sv = sinalVitalService.processarLeitura(req.toSinalVitalRequest());

        return ResponseEntity.ok(Map.of(
                "status", "processado",
                "sinalVitalId", sv.getId(),
                "news2Score", sv.getNews2Score(),
                "nivelRisco", sv.getNivelRisco().name(),
                "quedaDetectada", sv.getQuedaDetectada(),
                "timestamp", sv.getTimestamp().toString()
        ));
    }
}
