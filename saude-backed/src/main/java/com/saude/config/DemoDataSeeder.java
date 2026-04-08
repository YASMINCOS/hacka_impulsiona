package com.saude.config;

import com.saude.model.Paciente;
import com.saude.model.Pulseira;
import com.saude.model.Triagem;
import com.saude.repository.PacienteRepository;
import com.saude.repository.PulseiraRepository;
import com.saude.repository.TriagemRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * Popula o banco com dados de demonstração na inicialização.
 *
 * Cria 5 pacientes + 5 pulseiras já vinculadas, prontas para
 * receber dados do hardware. O firmware do ESP32 só precisa ter
 * DEVICE_ID = "PULSEIRA-001" (ou o código correspondente) para
 * os dados chegarem vinculados ao paciente correto.
 *
 * Fluxo de dados do hardware:
 *   ESP32  →  POST /api/sinais-vitais  { "deviceId": "PULSEIRA-001", ... }
 *          →  SinalVitalService busca paciente por deviceId
 *          →  salva SinalVital vinculado ao paciente ✅
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DemoDataSeeder implements ApplicationRunner {

    private final PacienteRepository pacienteRepository;
    private final PulseiraRepository pulseiraRepository;
    private final TriagemRepository  triagemRepository;

    @Override
    public void run(ApplicationArguments args) {
        if (pacienteRepository.count() > 0) {
            log.info("Banco já populado, pulando seed.");
            return;
        }

        log.info("Carregando dados de demonstração...");

        criarPacienteComPulseira(
                "Maria Aparecida Santos", 68, "F",
                "LEITO-01", "ALA-A",
                "PULSEIRA-001", "Pulseira ESP32 – ALA-A Leito 01",
                "Insuficiência cardíaca congestiva"
        );
        criarPacienteComPulseira(
                "João Carlos Oliveira", 54, "M",
                "LEITO-02", "ALA-A",
                "PULSEIRA-002", "Pulseira ESP32 – ALA-A Leito 02",
                "DPOC exacerbado"
        );
        criarPacienteComPulseira(
                "Ana Beatriz Lima", 72, "F",
                "LEITO-03", "ALA-B",
                "PULSEIRA-003", "Pulseira ESP32 – ALA-B Leito 03",
                "Sepse de foco urinário"
        );
        criarPacienteComPulseira(
                "Pedro Henrique Costa", 45, "M",
                "LEITO-04", "ALA-B",
                "PULSEIRA-004", "Pulseira ESP32 – ALA-B Leito 04",
                "Pneumonia grave"
        );
        criarPacienteComPulseira(
                "Francisca Moreira", 81, "F",
                "LEITO-05", "ALA-C",
                "PULSEIRA-005", "Pulseira ESP32 – ALA-C Leito 05",
                "AVC isquêmico"
        );

        log.info("✅ Seed concluído: {} pacientes, {} pulseiras.",
                pacienteRepository.count(), pulseiraRepository.count());
    }

    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Cria paciente, vincula pulseira a ele e cria triagem inicial.
     * Depois deste método o hardware já pode enviar dados usando o codigoPulseira
     * como deviceId que o SinalVitalService vai encontrar o paciente.
     */
    private void criarPacienteComPulseira(
            String nome, int idade, String sexo,
            String leito, String ala,
            String codigoPulseira, String descricaoPulseira,
            String diagnostico) {

        // 1. Paciente — deviceId recebe o código da pulseira (chave de ligação com o hardware)
        Paciente paciente = new Paciente();
        paciente.setNome(nome);
        paciente.setIdade(idade);
        paciente.setSexo(sexo);
        paciente.setNumeroLeito(leito);
        paciente.setAlaHospitalar(ala);
        paciente.setDeviceId(codigoPulseira);          // ← o hardware envia este valor no JSON
        paciente.setDiagnosticoPrincipal(diagnostico);
        paciente.setDataInternacao(
                LocalDateTime.now().minusDays((long)(Math.random() * 5 + 1)));
        paciente.setStatus(Paciente.StatusPaciente.ESTAVEL);
        pacienteRepository.save(paciente);

        // 2. Pulseira — criada já no status EM_USO e apontando para o paciente
        Pulseira pulseira = Pulseira.builder()
                .codigo(codigoPulseira)                // mesmo valor que deviceId
                .descricao(descricaoPulseira)
                .status(Pulseira.StatusPulseira.EM_USO)
                .pacienteVinculado(paciente)
                .vinculadoPor("SEEDER")
                .dataVinculacao(paciente.getDataInternacao())
                .build();
        pulseiraRepository.save(pulseira);

        // 3. Triagem inicial obrigatória
        Triagem triagem = Triagem.builder()
                .paciente(paciente)
                .dataTriagem(paciente.getDataInternacao())
                .queixaPrincipal("Admissão hospitalar – " + diagnostico)
                .classificacaoManchester(Triagem.ClassificacaoManchester.AMARELO)
                .fcInicial(85)
                .frInicial(18)
                .tempInicial(37.2)
                .spo2Inicial(95.0)
                .paInicial("130/80")
                .escalaDor(4)
                .comorbidades("Hipertensão, Diabetes tipo 2")
                .medicamentosUso("Metformina 850mg, Enalapril 10mg")
                .enfermeiroResponsavel("Enf. Demo")
                .build();
        triagemRepository.save(triagem);

        log.info("  → {} | {} | deviceId={}", leito, nome, codigoPulseira);
    }
}
