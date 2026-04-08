package com.saude.service;

import com.saude.dto.TriagemRequest;
import com.saude.model.Paciente;
import com.saude.model.Triagem;
import com.saude.repository.PacienteRepository;
import com.saude.repository.TriagemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class TriagemService {

    private final TriagemRepository triagemRepository;
    private final PacienteRepository pacienteRepository;

    @Transactional
    public Triagem registrar(TriagemRequest req) {
        Optional<Triagem> existente = triagemRepository.findByPacienteId(req.pacienteId());
        if (existente.isPresent()) {
            throw new IllegalStateException(
                    "Paciente " + req.pacienteId() + " já possui triagem registrada. " +
                            "Use o endpoint de atualização.");
        }
        Paciente paciente = pacienteRepository.findById(req.pacienteId())
                .orElseThrow(() -> new IllegalArgumentException("Paciente não encontrado: " + req.pacienteId()));

        Triagem triagem = Triagem.builder()
                .paciente(paciente)
                .dataTriagem(LocalDateTime.now())
                .queixaPrincipal(req.queixaPrincipal())
                .classificacaoManchester(req.classificacaoManchester() != null
                        ? Triagem.ClassificacaoManchester.valueOf(req.classificacaoManchester())
                        : Triagem.ClassificacaoManchester.AMARELO)
                .paInicial(req.paInicial())
                .fcInicial(req.fcInicial())
                .frInicial(req.frInicial())
                .tempInicial(req.tempInicial())
                .spo2Inicial(req.spo2Inicial())
                .glicemiaCapilar(req.glicemiaCapilar())
                .pesoKg(req.pesoKg())
                .alturaCm(req.alturaCm())
                .escalaDor(req.escalaDor())
                .alergias(req.alergias())
                .medicamentosUso(req.medicamentosUso())
                .comorbidades(req.comorbidades())
                .examesSolicitados(req.examesSolicitados())
                .resultadosExames(req.resultadosExames())
                .enfermeiroResponsavel(req.enfermeiroResponsavel())
                .fhirEncounterId(req.fhirEncounterId())
                .build();

        return triagemRepository.save(triagem);
    }

    public Triagem buscarPorPaciente(Long pacienteId) {
        return triagemRepository.findByPacienteId(pacienteId)
                .orElseThrow(() -> new IllegalArgumentException("Triagem não encontrada para paciente: " + pacienteId));
    }
}
