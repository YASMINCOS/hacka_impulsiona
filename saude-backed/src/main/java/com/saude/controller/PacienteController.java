package com.saude.controller;

import com.saude.model.Paciente;
import com.saude.repository.PacienteRepository;
import com.saude.service.FhirService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/pacientes")
@RequiredArgsConstructor
public class PacienteController {

    private final PacienteRepository pacienteRepository;
    private final FhirService fhirService;

    @GetMapping
    public ResponseEntity<List<Paciente>> listar() {
        return ResponseEntity.ok(pacienteRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Paciente> buscar(@PathVariable Long id) {
        return pacienteRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Paciente> criar(@RequestBody Paciente paciente) {
        return ResponseEntity.ok(pacienteRepository.save(paciente));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Paciente> atualizar(@PathVariable Long id,
                                               @RequestBody Paciente dados) {
        return pacienteRepository.findById(id).map(p -> {
            p.setNome(dados.getNome());
            p.setNumeroLeito(dados.getNumeroLeito());
            p.setAlaHospitalar(dados.getAlaHospitalar());
            p.setDeviceId(dados.getDeviceId());
            p.setDiagnosticoPrincipal(dados.getDiagnosticoPrincipal());
            return ResponseEntity.ok(pacienteRepository.save(p));
        }).orElse(ResponseEntity.notFound().build());
    }

    /**
     * Vincula uma pulseira a um paciente.
     * A pulseira envia o deviceId; aqui mapeamos ao paciente correto.
     */
    @PatchMapping("/{id}/vincular-pulseira")
    public ResponseEntity<Paciente> vincularPulseira(@PathVariable Long id,
                                                      @RequestBody Map<String, String> body) {
        String deviceId = body.get("deviceId");
        return pacienteRepository.findById(id).map(p -> {
            p.setDeviceId(deviceId);
            return ResponseEntity.ok(pacienteRepository.save(p));
        }).orElse(ResponseEntity.notFound().build());
    }

    /**
     * Busca dados do prontuário via FHIR para enriquecer o perfil do paciente.
     */
    @GetMapping("/{id}/fhir")
    public ResponseEntity<?> buscarFhir(@PathVariable Long id) {
        return pacienteRepository.findById(id).map(p ->
                fhirService.buscarDadosPaciente(p.getFhirPatientId())
                        .map(ResponseEntity::ok)
                        .orElse(ResponseEntity.notFound().build())
        ).orElse(ResponseEntity.notFound().build());
    }
}
