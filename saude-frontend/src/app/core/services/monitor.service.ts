import { Injectable, signal, computed, inject, OnDestroy } from '@angular/core';
import { Subject, Subscription, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  WsMessage,
  WsSinalVital,
  WsAlerta,
  PatientMonitorState,
  DashboardStats,
  RISCO_CONFIG,
} from '../models/domain.models';

export type WsStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

@Injectable({ providedIn: 'root' })
export class MonitorService implements OnDestroy {
  // ── Public signals ────────────────────────────────────────────────────────
  readonly wsStatus = signal<WsStatus>('disconnected');
  readonly messageCount = signal(0);
  readonly patients = signal<Map<number, PatientMonitorState>>(new Map());
  readonly alerts = signal<WsAlerta[]>([]);
  readonly wsLog = signal<{ ts: Date; text: string; level: 'info' | 'warn' | 'error' }[]>([]);

  readonly stats = computed<DashboardStats>(() => {
    const map = this.patients();
    const vals = Array.from(map.values());
    return {
      total:        vals.length,
      estaveis:     vals.filter(p => p.nivelRisco === 'BAIXO_VERDE').length,
      atencao:      vals.filter(p => p.nivelRisco === 'MEDIO_AMARELO' || p.nivelRisco === 'ALTO_LARANJA').length,
      criticos:     vals.filter(p => p.nivelRisco === 'CRITICO_VERMELHO' || p.nivelRisco === 'QUEDA_EMERGENCIA').length,
      alertasAtivos: this.alerts().filter(a => !('reconhecido' in a)).length,
    };
  });

  readonly sortedPatients = computed(() => {
    const map = this.patients();
    const order: Record<string, number> = {
      QUEDA_EMERGENCIA: 0,
      CRITICO_VERMELHO: 1,
      ALTO_LARANJA:     2,
      MEDIO_AMARELO:    3,
      BAIXO_VERDE:      4,
    };
    return Array.from(map.values()).sort(
      (a, b) => (order[a.nivelRisco] ?? 5) - (order[b.nivelRisco] ?? 5)
    );
  });

  // ── Internal ──────────────────────────────────────────────────────────────
  private ws: WebSocket | null = null;
  private reconnectTimer: Subscription | null = null;

  // ── Public event streams ──────────────────────────────────────────────────
  readonly newAlert$ = new Subject<WsAlerta>();

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;
    this.wsStatus.set('connecting');
    this.log('info', `Conectando a ${environment.wsUrl}…`);

    try {
      this.ws = new WebSocket(environment.wsUrl);

      this.ws.onopen = () => {
        this.wsStatus.set('connected');
        this.log('info', 'WebSocket conectado.');
        this.reconnectTimer?.unsubscribe();
      };

      this.ws.onmessage = (evt) => {
        this.messageCount.update(n => n + 1);
        this.handleMessage(evt.data);
        this.log('info', evt.data.substring(0, 100));
      };

      this.ws.onclose = () => {
        this.wsStatus.set('disconnected');
        this.log('warn', 'Conexão encerrada. Reconectando em 5s…');
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.wsStatus.set('error');
        this.log('error', 'Erro no WebSocket. Backend rodando?');
        this.scheduleReconnect();
      };
    } catch (e) {
      this.wsStatus.set('error');
      this.log('error', `Falha: ${(e as Error).message}`);
      this.scheduleReconnect();
    }
  }

  disconnect(): void {
    this.reconnectTimer?.unsubscribe();
    this.ws?.close();
    this.ws = null;
  }

  // Called after fetching painel via REST to hydrate signals
  hydrateFromRest(sinal: {
    paciente?: { id: number; nome: string; numeroLeito: string };
    deviceId: string;
    freqRespiratoria: number;
    spo2: number;
    pas: number;
    pad: number;
    freqCardiaca: number;
    temperatura: number;
    nivelConsciencia: 'A' | 'C' | 'V' | 'P' | 'U';
    news2Score: number;
    nivelRisco: PatientMonitorState['nivelRisco'];
    quedaDetectada: boolean;
  }): void {
    if (!sinal.paciente) return;
    this.upsertPatient({
      pacienteId:      sinal.paciente.id,
      deviceId:        sinal.deviceId,
      nomePaciente:    sinal.paciente.nome,
      leito:           sinal.paciente.numeroLeito,
      news2Score:      sinal.news2Score,
      nivelRisco:      sinal.nivelRisco,
      quedaDetectada:  sinal.quedaDetectada,
      freqRespiratoria: sinal.freqRespiratoria,
      spo2:            sinal.spo2,
      pas:             sinal.pas,
      pad:             sinal.pad,
      freqCardiaca:    sinal.freqCardiaca,
      temperatura:     sinal.temperatura,
      nivelConsciencia: sinal.nivelConsciencia,
      updatedAt:       new Date(),
    });
  }

  acknowledgeAlert(id: number): void {
    this.alerts.update(list => list.filter(a => a.id !== id));
  }

  // ── Private ───────────────────────────────────────────────────────────────
  private handleMessage(raw: string): void {
    try {
      const msg = JSON.parse(raw) as WsMessage;
      if (msg.type === 'SINAL_VITAL') {
        const sv = msg as WsSinalVital;
        this.upsertPatient({
          pacienteId:       sv.pacienteId,
          deviceId:         sv.deviceId,
          nomePaciente:     sv.nomePaciente,
          leito:            sv.leito,
          news2Score:       sv.news2Score,
          nivelRisco:       sv.nivelRisco,
          quedaDetectada:   sv.quedaDetectada,
          freqRespiratoria: sv.freqRespiratoria,
          spo2:             sv.spo2,
          pas:              sv.pas,
          pad:              sv.pad,
          freqCardiaca:     sv.freqCardiaca,
          temperatura:      sv.temperatura,
          nivelConsciencia: sv.nivelConsciencia,
          updatedAt:        new Date(),
          isNew:            true,
        });
      } else if (msg.type === 'ALERTA') {
        const alerta = msg as WsAlerta;
        this.alerts.update(list => [alerta, ...list].slice(0, 50));
        this.newAlert$.next(alerta);
      }
    } catch { /* ignore */ }
  }

  private upsertPatient(state: PatientMonitorState): void {
    this.patients.update(map => {
      const next = new Map(map);
      next.set(state.pacienteId, state);
      return next;
    });
  }

  private scheduleReconnect(): void {
    this.reconnectTimer?.unsubscribe();
    this.reconnectTimer = timer(5000).subscribe(() => this.connect());
  }

  private log(level: 'info' | 'warn' | 'error', text: string): void {
    this.wsLog.update(list =>
      [{ ts: new Date(), text, level }, ...list].slice(0, 100)
    );
  }

  ngOnDestroy(): void {
    this.disconnect();
    this.newAlert$.complete();
  }
}
