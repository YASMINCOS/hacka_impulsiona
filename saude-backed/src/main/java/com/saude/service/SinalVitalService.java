package com.saude.service;

import com.saude.dto.SinalVitalRequest;
import com.saude.model.Alerta;
import com.saude.model.Paciente;
import com.saude.model.SinalVital;
import com.saude.repository.AlertaRepository;
import com.saude.repository.PacienteRepository;
import com.saude.repository.SinalVitalRepository;
import com.saude.websocket.AlertaWebSocketHandler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class SinalVitalService {

    private final SinalVitalRepository sinalVitalRepository;
    private final PacienteRepository pacienteRepository;
    private final AlertaRepository alertaRepository;
    private final News2Service news2Service;
    private final AlertaWebSocketHandler webSocketHandler;

    @Value("${saude.sensor.fall-threshold:15.0}")
    private double fallThreshold;

    @Transactional
    public SinalVital processarLeitura(SinalVitalRequest req) {
        Paciente paciente = pacienteRepository.findByDeviceId(req.deviceId())
                .orElseGet(() -> {
                    log.warn("Device {} não vinculado a paciente. Criando paciente placeholder.", req.deviceId());
                    Paciente p = new Paciente();
                    p.setNome("Paciente [" + req.deviceId() + "]");
                    p.setDeviceId(req.deviceId());
                    p.setStatus(Paciente.StatusPaciente.ESTAVEL);
                    return pacienteRepository.save(p);
                });

        // 2. Montar entidade
        SinalVital sv = SinalVital.builder()
                .paciente(paciente)
                .deviceId(req.deviceId())
                .timestamp(req.timestamp() != null ? req.timestamp() : LocalDateTime.now())
                .freqRespiratoria(req.freqRespiratoria())
                .spo2(req.spo2())
                .suplementoO2(req.suplementoO2() != null && req.suplementoO2())
                .pas(req.pas())
                .pad(req.pad())
                .freqCardiaca(req.freqCardiaca())
                .temperatura(req.temperatura())
                .nivelConsciencia(req.nivelConsciencia() != null ? req.nivelConsciencia() : "A")
                .aceleracaoQueda(req.aceleracaoQueda())
                .build();

        // 3. Detectar queda pelo acelerômetro
        boolean queda = detectarQueda(req.aceleracaoQueda(), req.quedaFlag());
        sv.setQuedaDetectada(queda);

        // 4. Calcular NEWS2
        News2Service.News2Result result = news2Service.calcular(sv);
        sv.setNews2Score(result.score());
        sv.setNivelRisco(result.nivelRisco());

        // 5. Persistir
        sv = sinalVitalRepository.save(sv);

        // 6. Atualizar status do paciente
        atualizarStatusPaciente(paciente, result.nivelRisco(), queda);

        // 7. Gerar alertas se necessário
        List<Alerta> alertas = gerarAlertas(paciente, sv, result);

        // 8. Push WebSocket para o painel
        if (!alertas.isEmpty()) {
            alertas.forEach(alerta -> webSocketHandler.enviarAlerta(alerta));
        }
        // Sempre envia atualização de sinais vitais para o painel
        webSocketHandler.enviarSinalVital(sv);

        log.info("Leitura processada: device={} NEWS2={} risco={} queda={}",
                req.deviceId(), result.score(), result.nivelRisco(), queda);

        return sv;
    }

    /**
     * Busca o último sinal vital de cada paciente ativo para o painel geral.
     */
    public List<SinalVital> buscarUltimasLeiturasPorPaciente() {
        return sinalVitalRepository.findUltimasLeiturasPorPaciente();
    }

    /**
     * Histórico de sinais vitais de um paciente (últimas N horas).
     */
    public List<SinalVital> historico(Long pacienteId, int horas) {
        LocalDateTime desde = LocalDateTime.now().minusHours(horas);
        return sinalVitalRepository.findByPacienteIdAndTimestampAfterOrderByTimestampAsc(pacienteId, desde);
    }

    // ─── Privados ────────────────────────────────────────────────────────

    private boolean detectarQueda(Double aceleracao, Boolean quedaFlag) {
        if (Boolean.TRUE.equals(quedaFlag)) return true;
        if (aceleracao != null && aceleracao >= fallThreshold) return true;
        return false;
    }

    private void atualizarStatusPaciente(Paciente paciente, SinalVital.NivelRisco risco, boolean queda) {
        Paciente.StatusPaciente novoStatus = switch (risco) {
            case QUEDA_EMERGENCIA, CRITICO_VERMELHO -> Paciente.StatusPaciente.CRITICO;
            case ALTO_LARANJA, MEDIO_AMARELO -> Paciente.StatusPaciente.ATENCAO;
            default -> Paciente.StatusPaciente.ESTAVEL;
        };
        if (novoStatus != paciente.getStatus()) {
            paciente.setStatus(novoStatus);
            pacienteRepository.save(paciente);
        }
    }

    private List<Alerta> gerarAlertas(Paciente paciente, SinalVital sv, News2Service.News2Result result) {
        List<Alerta> alertas = new java.util.ArrayList<>();

        // Alerta de queda - prioridade máxima
        if (Boolean.TRUE.equals(sv.getQuedaDetectada())) {
            alertas.add(criarAlerta(paciente, sv, Alerta.TipoAlerta.QUEDA_DETECTADA,
                    Alerta.Severidade.EMERGENCIA,
                    "⚠️ QUEDA/DESMAIO DETECTADO",
                    "Paciente pode ter caído ou desmaiado. Aceleração de " +
                    (sv.getAceleracaoQueda() != null ? sv.getAceleracaoQueda().intValue() : "?") +
                    " m/s² detectada pelo sensor. Verificação imediata necessária.",
                    result));
        }

        // Alertas NEWS2
        if (result.nivelRisco() == SinalVital.NivelRisco.CRITICO_VERMELHO) {
            alertas.add(criarAlerta(paciente, sv, Alerta.TipoAlerta.NEWS2_CRITICAL,
                    Alerta.Severidade.EMERGENCIA,
                    "🔴 NEWS2 CRÍTICO: " + result.score() + " pontos",
                    result.acaoRecomendada(), result));

        } else if (result.nivelRisco() == SinalVital.NivelRisco.ALTO_LARANJA) {
            alertas.add(criarAlerta(paciente, sv, Alerta.TipoAlerta.NEWS2_RED,
                    Alerta.Severidade.URGENTE,
                    "🟠 NEWS2 ALTO: " + result.score() + " pontos",
                    result.acaoRecomendada(), result));

        } else if (result.nivelRisco() == SinalVital.NivelRisco.MEDIO_AMARELO) {
            // Só alerta se ainda não existe alerta aberto nos últimos 30 min
            long alertasRecentes = alertaRepository.countRecentesByPacienteAndTipo(
                    paciente.getId(), Alerta.TipoAlerta.NEWS2_AMBER,
                    LocalDateTime.now().minusMinutes(30));
            if (alertasRecentes == 0) {
                alertas.add(criarAlerta(paciente, sv, Alerta.TipoAlerta.NEWS2_AMBER,
                        Alerta.Severidade.AVISO,
                        "🟡 NEWS2 ATENÇÃO: " + result.score() + " pontos",
                        result.acaoRecomendada(), result));
            }
        }

        // Alertas específicos por parâmetro (SpO2 crítico isolado)
        if (sv.getSpo2() != null && sv.getSpo2() < 88) {
            alertas.add(criarAlerta(paciente, sv, Alerta.TipoAlerta.SPO2_CRITICO,
                    Alerta.Severidade.URGENTE,
                    "SpO2 crítico: " + sv.getSpo2() + "%",
                    "Saturação de oxigênio criticamente baixa. Verificar oxigenoterapia.", result));
        }

        // Consciência alterada
        if (sv.getNivelConsciencia() != null && !sv.getNivelConsciencia().equals("A")) {
            alertas.add(criarAlerta(paciente, sv, Alerta.TipoAlerta.CONSCIENCIA_ALTERADA,
                    Alerta.Severidade.URGENTE,
                    "Alteração de consciência: " + sv.getNivelConsciencia(),
                    "Paciente apresenta alteração no nível de consciência (ACVPU=" +
                    sv.getNivelConsciencia() + "). Avaliação médica necessária.", result));
        }

        return alertaRepository.saveAll(alertas);
    }

    private Alerta criarAlerta(Paciente paciente, SinalVital sv, Alerta.TipoAlerta tipo,
            Alerta.Severidade sev, String msg, String sugestao, News2Service.News2Result result) {
        return Alerta.builder()
                .paciente(paciente)
                .sinalVitalOrigem(sv)
                .timestamp(LocalDateTime.now())
                .tipoAlerta(tipo)
                .severidade(sev)
                .mensagem(msg)
                .sugestaoClinica(sugestao)
                .news2Score(result.score())
                .reconhecido(false)
                .pushEnviado(true)
                .build();
    }
}
