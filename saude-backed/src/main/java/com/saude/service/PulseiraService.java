package com.saude.service;

import com.saude.dto.CadastroPulseiraRequest;
import com.saude.dto.VincularPulseiraRequest;
import com.saude.model.Paciente;
import com.saude.model.Pulseira;
import com.saude.repository.PacienteRepository;
import com.saude.repository.PulseiraRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PulseiraService {

    private final PulseiraRepository pulseiraRepository;
    private final PacienteRepository pacienteRepository;

    // ─── Cadastro ────────────────────────────────────────────────────────────

    /**
     * Cadastra uma nova pulseira no sistema.
     * O código deve coincidir exatamente com o "deviceId" enviado pelo firmware.
     */
    @Transactional
    public Pulseira cadastrar(CadastroPulseiraRequest req) {
        if (pulseiraRepository.existsByCodigo(req.codigo())) {
            throw new IllegalArgumentException("Já existe uma pulseira com o código: " + req.codigo());
        }

        Pulseira pulseira = Pulseira.builder()
                .codigo(req.codigo())
                .descricao(req.descricao())
                .status(Pulseira.StatusPulseira.DISPONIVEL)
                .build();

        log.info("Pulseira cadastrada: {}", pulseira.getCodigo());
        return pulseiraRepository.save(pulseira);
    }

    // ─── Vinculação ──────────────────────────────────────────────────────────

    /**
     * Vincula uma pulseira a um paciente durante a triagem.
     *
     * Regras:
     *  - A pulseira deve estar com status DISPONIVEL
     *  - O paciente não pode ter outra pulseira já vinculada
     *  - A vinculação sincroniza o deviceId no Paciente (para que SinalVitalService funcione)
     */
    @Transactional
    public Pulseira vincularAoPaciente(VincularPulseiraRequest req) {
        // 1. Buscar e validar a pulseira
        Pulseira pulseira = pulseiraRepository.findByCodigo(req.codigoPulseira())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Pulseira não encontrada: " + req.codigoPulseira()));

        if (pulseira.getStatus() == Pulseira.StatusPulseira.EM_USO) {
            throw new IllegalStateException(
                    "Pulseira " + req.codigoPulseira() + " já está em uso pelo paciente: "
                    + pulseira.getPacienteVinculado().getNome());
        }

        if (pulseira.getStatus() == Pulseira.StatusPulseira.MANUTENCAO
                || pulseira.getStatus() == Pulseira.StatusPulseira.INATIVA) {
            throw new IllegalStateException(
                    "Pulseira " + req.codigoPulseira() + " não está disponível. Status: " + pulseira.getStatus());
        }

        // 2. Buscar e validar o paciente
        Paciente paciente = pacienteRepository.findById(req.pacienteId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Paciente não encontrado: " + req.pacienteId()));

        // Se o paciente já tem outra pulseira vinculada, desvincular a anterior
        pulseiraRepository.findByPacienteVinculadoId(paciente.getId())
                .ifPresent(antiga -> {
                    log.warn("Paciente {} já tinha a pulseira {}. Desvinculando.", paciente.getNome(), antiga.getCodigo());
                    antiga.setStatus(Pulseira.StatusPulseira.DISPONIVEL);
                    antiga.setPacienteVinculado(null);
                    antiga.setDataDesvinculacao(LocalDateTime.now());
                    pulseiraRepository.save(antiga);
                });

        // 3. Fazer a vinculação
        pulseira.setStatus(Pulseira.StatusPulseira.EM_USO);
        pulseira.setPacienteVinculado(paciente);
        pulseira.setVinculadoPor(req.vinculadoPor());
        pulseira.setDataVinculacao(LocalDateTime.now());

        // 4. Sincronizar deviceId no Paciente (o SinalVitalService usa paciente.deviceId)
        paciente.setDeviceId(pulseira.getCodigo());
        pacienteRepository.save(paciente);

        log.info("Pulseira {} vinculada ao paciente {} por {}",
                pulseira.getCodigo(), paciente.getNome(), req.vinculadoPor());

        return pulseiraRepository.save(pulseira);
    }

    /**
     * Desvincula a pulseira do paciente (ex: alta, troca de pulseira).
     */
    @Transactional
    public Pulseira desvincular(Long pulseiraId) {
        Pulseira pulseira = pulseiraRepository.findById(pulseiraId)
                .orElseThrow(() -> new IllegalArgumentException("Pulseira não encontrada: " + pulseiraId));

        if (pulseira.getPacienteVinculado() != null) {
            Paciente paciente = pulseira.getPacienteVinculado();
            paciente.setDeviceId(null);
            pacienteRepository.save(paciente);
        }

        pulseira.setPacienteVinculado(null);
        pulseira.setStatus(Pulseira.StatusPulseira.DISPONIVEL);
        pulseira.setDataDesvinculacao(LocalDateTime.now());

        log.info("Pulseira {} desvinculada.", pulseira.getCodigo());
        return pulseiraRepository.save(pulseira);
    }

    // ─── Consultas ───────────────────────────────────────────────────────────

    public List<Pulseira> listarTodas() {
        return pulseiraRepository.findAll();
    }

    public List<Pulseira> listarDisponiveis() {
        return pulseiraRepository.findByStatus(Pulseira.StatusPulseira.DISPONIVEL);
    }

    public Pulseira buscarPorCodigo(String codigo) {
        return pulseiraRepository.findByCodigo(codigo)
                .orElseThrow(() -> new IllegalArgumentException("Pulseira não encontrada: " + codigo));
    }
}
