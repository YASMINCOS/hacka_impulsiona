package com.saude.service;

import com.saude.model.SinalVital;
import com.saude.model.SinalVital.NivelRisco;
import org.springframework.stereotype.Service;


@Service
public class News2Service {

    /**
     * Calcula o escore NEWS2 completo para um registro de sinais vitais.
     * Retorna o score (0-20) e já seta nivelRisco no objeto.
     */
    public News2Result calcular(SinalVital sv) {
        int score = 0;
        StringBuilder breakdown = new StringBuilder();
        boolean parametroCriticoIsolado = false;

        // 1. Frequência Respiratória (resp/min)
        if (sv.getFreqRespiratoria() != null) {
            int frScore = calcularFreqRespiratoria(sv.getFreqRespiratoria());
            score += frScore;
            if (frScore >= 3) parametroCriticoIsolado = true;
            breakdown.append("FR=").append(frScore).append(" ");
        }

        // 2. SpO2
        if (sv.getSpo2() != null) {
            boolean usaO2 = Boolean.TRUE.equals(sv.getSuplementoO2());
            int spo2Score = calcularSpo2(sv.getSpo2(), usaO2);
            score += spo2Score;
            if (spo2Score >= 3) parametroCriticoIsolado = true;
            breakdown.append("SpO2=").append(spo2Score).append(" ");
        }

        // 3. Uso de O2 suplementar
        if (Boolean.TRUE.equals(sv.getSuplementoO2())) {
            score += 2;
            breakdown.append("O2sup=2 ");
        }

        // 4. Pressão Arterial Sistólica
        if (sv.getPas() != null) {
            int pasScore = calcularPas(sv.getPas());
            score += pasScore;
            if (pasScore >= 3) parametroCriticoIsolado = true;
            breakdown.append("PAS=").append(pasScore).append(" ");
        }

        // 5. Frequência Cardíaca
        if (sv.getFreqCardiaca() != null) {
            int fcScore = calcularFreqCardiaca(sv.getFreqCardiaca());
            score += fcScore;
            if (fcScore >= 3) parametroCriticoIsolado = true;
            breakdown.append("FC=").append(fcScore).append(" ");
        }

        // 6. Temperatura
        if (sv.getTemperatura() != null) {
            int tempScore = calcularTemperatura(sv.getTemperatura());
            score += tempScore;
            breakdown.append("TEMP=").append(tempScore).append(" ");
        }

        // 7. Nível de Consciência (ACVPU)
        if (sv.getNivelConsciencia() != null) {
            int conscienciaScore = calcularConsciencia(sv.getNivelConsciencia());
            score += conscienciaScore;
            if (conscienciaScore >= 3) parametroCriticoIsolado = true;
            breakdown.append("ACVPU=").append(conscienciaScore).append(" ");
        }

        // Clamp em 20
        score = Math.min(score, 20);

        // Determinar nível de risco
        NivelRisco risco;
        String frequenciaMonitoramento;
        String acaoRecomendada;

        if (Boolean.TRUE.equals(sv.getQuedaDetectada())) {
            risco = NivelRisco.QUEDA_EMERGENCIA;
            frequenciaMonitoramento = "IMEDIATO";
            acaoRecomendada = "EMERGÊNCIA: Queda/desmaio detectado. Acionar equipe de emergência imediatamente.";
        } else if (score >= 7) {
            risco = NivelRisco.CRITICO_VERMELHO;
            frequenciaMonitoramento = "Monitoramento contínuo";
            acaoRecomendada = "EMERGÊNCIA: Chamar médico imediatamente. Considerar UTI. Monitoramento contínuo.";
        } else if (score >= 5 || (score >= 3 && parametroCriticoIsolado)) {
            risco = NivelRisco.ALTO_LARANJA;
            frequenciaMonitoramento = "A cada 1 hora";
            acaoRecomendada = "URGENTE: Acionar médico responsável. Reavaliação a cada 1h. Considerar aumento do nível de cuidado.";
        } else if (score >= 3) {
            risco = NivelRisco.MEDIO_AMARELO;
            frequenciaMonitoramento = "A cada 4-6 horas";
            acaoRecomendada = "ATENÇÃO: Aumentar frequência de monitoramento. Comunicar enfermeiro responsável.";
        } else if (score >= 1) {
            risco = NivelRisco.BAIXO_VERDE;
            frequenciaMonitoramento = "A cada 12 horas";
            acaoRecomendada = "ESTÁVEL: Manter monitoramento de rotina a cada 12h.";
        } else {
            risco = NivelRisco.BAIXO_VERDE;
            frequenciaMonitoramento = "A cada 12 horas";
            acaoRecomendada = "ESTÁVEL: Todos os parâmetros dentro da normalidade.";
        }

        return new News2Result(score, risco, breakdown.toString().trim(),
                frequenciaMonitoramento, acaoRecomendada, parametroCriticoIsolado);
    }

    // ─── Tabelas NEWS2 ─────────────────────────────────────────────────────

    /** Frequência Respiratória (resp/min) */
    private int calcularFreqRespiratoria(int fr) {
        if (fr <= 8) return 3;
        if (fr <= 11) return 1;
        if (fr <= 20) return 0;
        if (fr <= 24) return 2;
        return 3; // ≥25
    }

    /** SpO2 Escala 1 (padrão) - sem hipercapnia */
    private int calcularSpo2(double spo2, boolean usaO2) {
        // Escala 1 (pacientes sem hipercapnia - maioria dos casos)
        if (spo2 <= 83) return 3;
        if (spo2 <= 85) return 2;
        if (spo2 <= 87) return 1;
        if (spo2 <= 92 && !usaO2) return 0;
        if (spo2 <= 94 && usaO2) return 0;
        if (spo2 <= 95) return 1;
        if (spo2 <= 96) return 2;
        // ≥97 com O2 ou ≥96 sem O2 = normal
        if (usaO2 && spo2 >= 97) return 3; // alta SpO2 com O2 pode ser problemática
        return 0;
    }

    /** Pressão Arterial Sistólica (mmHg) */
    private int calcularPas(int pas) {
        if (pas <= 90) return 3;
        if (pas <= 100) return 2;
        if (pas <= 110) return 1;
        if (pas <= 219) return 0;
        return 3; // ≥220
    }

    /** Frequência Cardíaca (bpm) */
    private int calcularFreqCardiaca(int fc) {
        if (fc <= 40) return 3;
        if (fc <= 50) return 1;
        if (fc <= 90) return 0;
        if (fc <= 110) return 1;
        if (fc <= 130) return 2;
        return 3; // ≥131
    }

    /** Temperatura (°C) */
    private int calcularTemperatura(double temp) {
        if (temp <= 35.0) return 3;
        if (temp <= 36.0) return 1;
        if (temp <= 38.0) return 0;
        if (temp <= 39.0) return 1;
        return 2; // ≥39.1
    }

    /** ACVPU - Nível de Consciência */
    private int calcularConsciencia(String acvpu) {
        return switch (acvpu.toUpperCase().trim()) {
            case "A" -> 0; // Alert - alerta
            case "C" -> 3; // Confusion - confusão nova
            case "V" -> 3; // Voice - responde a voz
            case "P" -> 3; // Pain - responde à dor
            case "U" -> 3; // Unresponsive - irresponsivo
            default -> 0;
        };
    }

    // ─── Result record ────────────────────────────────────────────────────

    public record News2Result(
        int score,
        NivelRisco nivelRisco,
        String breakdown,
        String frequenciaMonitoramento,
        String acaoRecomendada,
        boolean parametroCriticoIsolado
    ) {}
}
