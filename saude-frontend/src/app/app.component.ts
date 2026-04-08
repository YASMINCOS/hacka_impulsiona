import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MonitorService } from './core/services/monitor.service';
import { SinalVitalService } from './core/services/sinal-vital.service';
import { AlertaService } from './core/services/alerta.service';
import { WsAlerta } from './core/models/domain.models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="flex h-screen bg-canvas-50 overflow-hidden">

      <!-- ── Sidebar ─────────────────────────────────────────────────── -->
      <aside class="w-[220px] flex-shrink-0 bg-white border-r border-canvas-200/80 flex flex-col">
        <!-- Logo -->
        <div class="h-[60px] flex items-center gap-3 px-5 border-b border-canvas-100">
          <div class="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
          </div>
          <div>
            <div class="font-display font-bold text-canvas-900 text-[15px] leading-none">Saúde</div>
            <div class="text-[10px] text-canvas-400 font-mono tracking-wide mt-0.5">MONITORAMENTO</div>
          </div>
        </div>

        <!-- Nav -->
        <nav class="flex-1 p-3 space-y-0.5">
          <div class="section-heading px-3 py-2 mb-1">Geral</div>

          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            Dashboard
          </a>

          <div class="section-heading px-3 py-2 mt-4 mb-1">Sistema</div>

          <a routerLink="/pacientes" routerLinkActive="active" class="nav-item">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Pacientes
          </a>

          <a routerLink="/pulseiras" routerLinkActive="active" class="nav-item">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="8" cy="12" r="1.5" fill="currentColor"/><circle cx="16" cy="12" r="1.5" fill="currentColor"/></svg>
            Pulseiras
          </a>

          <a routerLink="/usuarios" routerLinkActive="active" class="nav-item">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Usuários
          </a>
        </nav>

        <!-- WS Status -->
        <div class="p-4 border-t border-canvas-100">
          <div class="flex items-center gap-2">
            <span [class]="wsDotClass" class="live-dot w-2 h-2 rounded-full flex-shrink-0"></span>
            <span class="text-xs font-mono text-canvas-500">{{ wsLabel }}</span>
          </div>
          <div class="text-[10px] text-canvas-400 mt-1 font-mono">{{ msgCount() }} mensagens</div>
        </div>
      </aside>

      <!-- ── Main area ────────────────────────────────────────────────── -->
      <div class="flex-1 flex flex-col min-w-0 overflow-hidden">

        <!-- Header -->
        <header class="h-[60px] flex-shrink-0 bg-white border-b border-canvas-200/80 flex items-center justify-between px-6">
          <div class="flex items-center gap-3">
            <!-- Critical alerts count -->
            <div *ngIf="criticalCount() > 0"
              class="flex items-center gap-2 bg-status-red/8 border border-status-red/20 rounded-lg px-3 py-1.5 animate-fade-in">
              <span class="live-dot bg-status-red text-status-red w-2 h-2"></span>
              <span class="text-xs font-semibold text-status-red">
                {{ criticalCount() }} alerta{{ criticalCount() > 1 ? 's' : '' }} ativo{{ criticalCount() > 1 ? 's' : '' }}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-4">
            <div class="text-xs font-mono text-canvas-400">{{ clock() }}</div>
            <div class="w-8 h-8 rounded-full bg-primary-600/10 border border-primary-200 flex items-center justify-center">
              <svg class="w-4 h-4 text-primary-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
          </div>
        </header>

        <!-- Alert bar -->
        <div *ngIf="activeAlerts().length > 0"
          class="bg-status-red/5 border-b border-status-red/20 px-6 py-2 flex flex-col gap-1.5 animate-fade-in">
          <div *ngFor="let alerta of activeAlerts().slice(0, 3)"
            class="flex items-center gap-3 text-sm">
            <span [class]="alerta.severidade === 'EMERGENCIA' ? 'badge-pink' : alerta.severidade === 'URGENTE' ? 'badge-red' : 'badge-yellow'"
              class="badge flex-shrink-0">
              {{ alerta.severidade }}
            </span>
            <span class="text-canvas-700 flex-1 truncate">
              <span class="font-semibold text-canvas-900">{{ alerta.nomePaciente }}</span>
              — {{ alerta.mensagem }}
            </span>
            <span class="text-xs text-canvas-400 font-mono flex-shrink-0">{{ alerta.timestamp | date:'HH:mm:ss' }}</span>
            <button (click)="ackAlert(alerta)"
              class="text-xs text-canvas-400 hover:text-canvas-600 border border-canvas-200 rounded px-2 py-0.5 flex-shrink-0 transition-colors">
              ACK
            </button>
          </div>
        </div>

        <!-- Page content -->
        <main class="flex-1 overflow-y-auto">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AppComponent implements OnInit {
  private monitor = inject(MonitorService);
  private sinalVitalService = inject(SinalVitalService);
  private alertaService = inject(AlertaService);

  readonly msgCount = this.monitor.messageCount;
  readonly wsStatus = this.monitor.wsStatus;
  readonly activeAlerts = this.monitor.alerts;
  readonly criticalCount = computed(() =>
    this.monitor.alerts().filter(a => a.severidade === 'EMERGENCIA' || a.severidade === 'URGENTE').length
  );

  readonly clock = signal('');

  get wsDotClass(): string {
    const s = this.wsStatus();
    return s === 'connected'    ? 'bg-status-green text-status-green'
         : s === 'connecting'   ? 'bg-status-yellow text-status-yellow'
         : s === 'error'        ? 'bg-status-red text-status-red'
         : 'bg-canvas-300 text-canvas-300';
  }

  get wsLabel(): string {
    const s = this.wsStatus();
    return s === 'connected'  ? 'Conectado'
         : s === 'connecting' ? 'Conectando…'
         : s === 'error'      ? 'Erro WS'
         : 'Desconectado';
  }

  ngOnInit(): void {
    this.monitor.connect();
    this.loadInitialData();
    this.startClock();

    // Flash title on new critical alerts
    this.monitor.newAlert$.subscribe(a => {
      if (a.severidade !== 'AVISO') {
        document.title = 'ALERTA — Saúde';
        setTimeout(() => (document.title = 'Saúde — Monitoramento'), 3000);
      }
    });
  }

  ackAlert(alerta: WsAlerta): void {
    this.alertaService.reconhecer(alerta.id, 'operador').subscribe(() => {
      this.monitor.acknowledgeAlert(alerta.id);
    });
  }

  private loadInitialData(): void {
    this.sinalVitalService.painel().subscribe(lista => {
      lista.forEach(sv => this.monitor.hydrateFromRest(sv as Parameters<typeof this.monitor.hydrateFromRest>[0]));
    });

    this.alertaService.ativos().subscribe(alertas => {
      alertas.forEach(a =>
        this.monitor.alerts.update(list => [
          ...list,
          { type: 'ALERTA', id: a.id, leito: a.leito, nomePaciente: a.nomePaciente ?? '',
            tipoAlerta: a.tipoAlerta, mensagem: a.mensagem, severidade: a.severidade,
            timestamp: a.timestamp } as WsAlerta,
        ])
      );
    });
  }

  private startClock(): void {
    const tick = () => {
      this.clock.set(new Date().toLocaleTimeString('pt-BR', { hour12: false }));
    };
    tick();
    setInterval(tick, 1000);
  }
}
