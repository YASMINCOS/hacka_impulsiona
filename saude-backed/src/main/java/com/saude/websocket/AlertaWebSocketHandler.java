package com.saude.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.saude.model.Alerta;
import com.saude.model.SinalVital;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;


@Component
@Slf4j
public class AlertaWebSocketHandler extends TextWebSocketHandler {

    private final Set<WebSocketSession> sessoes = new CopyOnWriteArraySet<>();
    private final ObjectMapper mapper = new ObjectMapper()
            .registerModule(new JavaTimeModule());

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessoes.add(session);
        log.info("Painel conectado: {} | Total conexões: {}", session.getId(), sessoes.size());
        enviarMensagem(session, """
            {"type":"CONNECTED","message":"Conectado ao monitor de sinais vitais Saude"}
        """);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessoes.remove(session);
        log.info("Painel desconectado: {} | Total conexões: {}", session.getId(), sessoes.size());
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        // Heartbeat / ping do cliente
        if (message.getPayload().contains("PING")) {
            enviarMensagem(session, "{\"type\":\"PONG\"}");
        }
    }

    /** Envia alerta para todos os painéis conectados */
    public void enviarAlerta(Alerta alerta) {
        try {
            AlertaPayload payload = new AlertaPayload(
                    "ALERTA",
                    alerta.getPaciente() != null ? alerta.getPaciente().getId() : null,
                    alerta.getPaciente() != null ? alerta.getPaciente().getNome() : "?",
                    alerta.getPaciente() != null ? alerta.getPaciente().getNumeroLeito() : "?",
                    alerta.getTipoAlerta().name(),
                    alerta.getSeveridade().name(),
                    alerta.getMensagem(),
                    alerta.getSugestaoClinica(),
                    alerta.getNews2Score(),
                    alerta.getTimestamp().toString()
            );
            broadcast(mapper.writeValueAsString(payload));
        } catch (Exception e) {
            log.error("Erro ao serializar alerta para WebSocket", e);
        }
    }

    /** Envia atualização de sinal vital para o painel */
    public void enviarSinalVital(SinalVital sv) {
        try {
            SinalVitalPayload payload = new SinalVitalPayload(
                    "SINAL_VITAL",
                    sv.getPaciente() != null ? sv.getPaciente().getId() : null,
                    sv.getDeviceId(),
                    sv.getFreqRespiratoria(),
                    sv.getSpo2(),
                    sv.getPas(),
                    sv.getPad(),
                    sv.getFreqCardiaca(),
                    sv.getTemperatura(),
                    sv.getNivelConsciencia(),
                    sv.getNews2Score(),
                    sv.getNivelRisco() != null ? sv.getNivelRisco().name() : null,
                    sv.getQuedaDetectada(),
                    sv.getTimestamp().toString()
            );
            broadcast(mapper.writeValueAsString(payload));
        } catch (Exception e) {
            log.error("Erro ao serializar sinal vital para WebSocket", e);
        }
    }

    private void broadcast(String json) {
        sessoes.removeIf(s -> !s.isOpen());
        sessoes.forEach(s -> enviarMensagem(s, json));
    }

    private void enviarMensagem(WebSocketSession session, String msg) {
        try {
            if (session.isOpen()) {
                session.sendMessage(new TextMessage(msg));
            }
        } catch (Exception e) {
            log.warn("Falha ao enviar mensagem para sessão {}: {}", session.getId(), e.getMessage());
        }
    }


    public record AlertaPayload(
            String type, Long pacienteId, String nomePaciente, String leito,
            String tipoAlerta, String severidade, String mensagem,
            String sugestaoClinica, Integer news2Score, String timestamp) {}

    public record SinalVitalPayload(
            String type, Long pacienteId, String deviceId,
            Integer freqRespiratoria, Double spo2, Integer pas, Integer pad,
            Integer freqCardiaca, Double temperatura, String nivelConsciencia,
            Integer news2Score, String nivelRisco, Boolean quedaDetectada, String timestamp) {}
}
