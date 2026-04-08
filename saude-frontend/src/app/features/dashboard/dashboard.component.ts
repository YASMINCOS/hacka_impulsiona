import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MonitorService } from '../../core/services/monitor.service';
import { SinalVitalService } from '../../core/services/sinal-vital.service';
import { PacienteService } from '../../core/services/paciente.service';
import { PatientCardComponent } from './patient-card.component';
import { NivelRisco, PatientMonitorState, Paciente } from '../../core/models/domain.models';

type FilterKey = 'todos' | 'CRITICO' | 'ATENCAO' | 'ESTAVEL';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, PatientCardComponent],
  template: `
    <div class="p-6 space-y-6 max-w-[1600px]">

      <!-- ── Page title ─────────────────────────────────────────────── -->
      <div class="flex items-end justify-between">
        <div>
          <h1 class="font-display font-bold text-canvas-900 text-2xl leading-none">Monitoramento</h1>
          <p class="text-canvas-500 text-sm mt-1">Sinais vitais em tempo real</p>
        </div>
        <button (click)="reloadPainel()" class="btn-secondary text-xs gap-1.5">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
          Atualizar
        </button>
      </div>

      <!-- ── Stats row ──────────────────────────────────────────────── -->
      <div class="grid grid-cols-5 gap-3">

        <div class="stat-chip">
          <span class="section-heading mb-1">Total</span>
          <span class="font-display font-bold text-3xl text-canvas-900 leading-none">{{ stats().total }}</span>
          <span class="text-xs text-canvas-400 mt-1">pacientes</span>
        </div>

        <div class="stat-chip">
          <span class="section-heading mb-1 text-status-green">Estáveis</span>
          <span class="font-display font-bold text-3xl text-status-green leading-none">{{ stats().estaveis }}</span>
          <span class="text-xs text-canvas-400 mt-1">NEWS2 0–4</span>
        </div>

        <div class="stat-chip">
          <span class="section-heading mb-1 text-status-orange">Atenção</span>
          <span class="font-display font-bold text-3xl text-status-orange leading-none">{{ stats().atencao }}</span>
          <span class="text-xs text-canvas-400 mt-1">NEWS2 5–6</span>
        </div>

        <div class="stat-chip border-status-red/20">
          <span class="section-heading mb-1 text-status-red">Críticos</span>
          <span class="font-display font-bold text-3xl text-status-red leading-none">{{ stats().criticos }}</span>
          <span class="text-xs text-canvas-400 mt-1">NEWS2 ≥7</span>
        </div>

        <div class="stat-chip border-status-red/20">
          <span class="section-heading mb-1 text-status-pink">Alertas</span>
          <span class="font-display font-bold text-3xl leading-none"
            [class]="stats().alertasAtivos > 0 ? 'text-status-pink animate-pulse-slow' : 'text-canvas-400'">
            {{ stats().alertasAtivos }}
          </span>
          <span class="text-xs text-canvas-400 mt-1">ativos</span>
        </div>
      </div>

      <!-- ── Filters + Grid ────────────────────────────────────────── -->
      <div>
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-1.5 bg-white border border-canvas-200 rounded-lg p-1">
            <button *ngFor="let f of filters" (click)="setFilter(f.key)"
              [class]="activeFilter() === f.key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-canvas-500 hover:text-canvas-700'"
              class="text-xs font-mono font-semibold px-3 py-1.5 rounded-md transition-all duration-150">
              {{ f.label }}
              <span *ngIf="f.count() > 0"
                [class]="activeFilter() === f.key ? 'bg-white/20' : 'bg-canvas-100'"
                class="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full">
                {{ f.count() }}
              </span>
            </button>
          </div>
        </div>

        <!-- Patient grid -->
        <div *ngIf="filtered().length > 0; else emptyState"
          class="grid gap-4"
          style="grid-template-columns: repeat(auto-fill, minmax(340px, 1fr))">
          <app-patient-card
            *ngFor="let p of filtered(); trackBy: trackById"
            [p]="p" />
        </div>

        <ng-template #emptyState>
          <div class="flex flex-col items-center justify-center py-20 text-canvas-400 gap-3">
            <svg class="w-10 h-10 opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>
            <p class="font-mono text-sm">Nenhum paciente nesta categoria</p>
            <p class="text-xs">Conecte o backend ou use o simulador</p>
          </div>
        </ng-template>
      </div>

      <!-- ── IoT Simulator ─────────────────────────────────────────── -->
      <details class="card overflow-hidden group">
        <summary class="flex items-center justify-between px-5 py-3.5 border-b border-canvas-100 cursor-pointer hover:bg-canvas-50/50 transition-colors">
          <div class="flex items-center gap-2">
            <svg class="w-4 h-4 text-canvas-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            <span class="text-sm font-semibold text-canvas-700">Simulador IoT</span>
          </div>
          <svg class="w-4 h-4 text-canvas-400 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
        </summary>

        <div class="px-5 py-3 border-b border-canvas-100 flex items-center gap-2 bg-canvas-50/30">
          <span class="text-xs text-canvas-400 font-mono">Backend:</span>
          <input [(ngModel)]="backendUrl" type="text"
            class="input w-56 text-xs py-1.5 px-2.5 font-mono" placeholder="http://localhost:8080">

          <span class="text-xs text-canvas-400 font-mono ml-4">Paciente:</span>
          <select [(ngModel)]="selectedPacienteId" class="input w-48 text-xs py-1.5 px-2.5 font-mono">
            <option [value]="0">Selecine um paciente</option>
            <option *ngFor="let p of allPacientes()" [value]="p.id">{{ p.nome }} (Leito {{ p.numeroLeito }})</option>
          </select>
        </div>

        <div class="p-5 grid grid-cols-3 gap-4 md:grid-cols-6">
          <div *ngFor="let field of simFields" class="flex flex-col gap-1.5">
            <label class="text-[10px] font-mono text-canvas-400 uppercase tracking-wider">{{ field.label }}</label>
            <input *ngIf="field.type !== 'select'" [(ngModel)]="sim[field.key]"
              [type]="field.type || 'number'" [step]="field.step || 1"
              class="input text-sm font-mono py-1.5">
            <select *ngIf="field.type === 'select'" [(ngModel)]="sim[field.key]"
              class="input text-sm font-mono py-1.5">
              <option value="A">A — Alerta</option>
              <option value="C">C — Confusão</option>
              <option value="V">V — Voz</option>
              <option value="P">P — Dor</option>
              <option value="U">U — Irresponsivo</option>
            </select>
          </div>
        </div>

        <div class="flex flex-wrap gap-2 px-5 pb-5">
          <button (click)="enviarLeitura()" class="btn-primary text-xs py-2 gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Enviar leitura
          </button>
          <button (click)="simularDeteriorizacao()" class="btn-secondary text-xs py-2 gap-1.5 border-status-orange/40 text-status-orange hover:bg-status-orange/5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Deterioração
          </button>
          <button (click)="simularQueda()" class="btn-danger text-xs py-2 gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Simular queda
          </button>
          <button (click)="toggleStream()" class="btn-secondary text-xs py-2 gap-1.5" [class.border-primary-300]="streaming()">
            <svg *ngIf="!streaming()" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            <svg *ngIf="streaming()" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>
            {{ streaming() ? 'Parar stream' : 'Auto-stream (5s)' }}
          </button>
        </div>

        <div *ngIf="simResponse()" [class]="simError() ? 'text-status-red' : 'text-status-green'"
          class="px-5 pb-4 font-mono text-xs whitespace-pre-wrap animate-fade-in">
          {{ simResponse() }}
        </div>
      </details>

    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private monitor = inject(MonitorService);
  private sinalVitalService = inject(SinalVitalService);
  private pacienteService = inject(PacienteService);

  readonly stats = this.monitor.stats;
  readonly wsLog = this.monitor.wsLog;
  readonly wsCount = this.monitor.messageCount;
  readonly activeFilter = signal<FilterKey>('todos');
  readonly alertLog = signal<{ ts: Date; text: string; level: string }[]>([]);
  readonly simResponse = signal('');
  readonly simError = signal(false);
  readonly streaming = signal(false);
  readonly allPacientes = signal<Paciente[]>([]);

  backendUrl = 'http://localhost:8080';
  selectedPacienteId = 0;
  private streamInterval: ReturnType<typeof setInterval> | null = null;

  // Simulator state
  sim: Record<string, string | number | boolean> = {
    deviceId: 'PULSEIRA-001',
    freqRespiratoria: 18,
    spo2: 96,
    pas: 120,
    pad: 80,
    freqCardiaca: 75,
    temperatura: 36.8,
    nivelConsciencia: 'A',
    aceleracaoQueda: 0.5,
  };

  simFields = [
    { key: 'deviceId',         label: 'Device ID',    type: 'text' },
    { key: 'freqRespiratoria', label: 'FR (resp/min)', type: 'number' },
    { key: 'spo2',             label: 'SpO2 (%)',      type: 'number', step: 0.5 },
    { key: 'pas',              label: 'PAS (mmHg)',    type: 'number' },
    { key: 'pad',              label: 'PAD (mmHg)',    type: 'number' },
    { key: 'freqCardiaca',     label: 'FC (bpm)',      type: 'number' },
    { key: 'temperatura',      label: 'Temp (°C)',     type: 'number', step: 0.1 },
    { key: 'nivelConsciencia', label: 'Consciência',   type: 'select' },
    { key: 'aceleracaoQueda',  label: 'Acel. (m/s²)',  type: 'number', step: 0.5 },
  ];

  filters = [
    { key: 'todos'  as FilterKey, label: 'Todos',    count: computed(() => this.monitor.sortedPatients().length) },
    { key: 'CRITICO'as FilterKey, label: 'Críticos', count: computed(() => this.monitor.sortedPatients().filter(p => p.nivelRisco === 'CRITICO_VERMELHO' || p.nivelRisco === 'QUEDA_EMERGENCIA').length) },
    { key: 'ATENCAO'as FilterKey, label: 'Atenção',  count: computed(() => this.monitor.sortedPatients().filter(p => p.nivelRisco === 'MEDIO_AMARELO' || p.nivelRisco === 'ALTO_LARANJA').length) },
    { key: 'ESTAVEL'as FilterKey, label: 'Estáveis', count: computed(() => this.monitor.sortedPatients().filter(p => p.nivelRisco === 'BAIXO_VERDE').length) },
  ];

  readonly filtered = computed(() => {
    const all = this.monitor.sortedPatients();
    switch (this.activeFilter()) {
      case 'CRITICO': return all.filter(p => p.nivelRisco === 'CRITICO_VERMELHO' || p.nivelRisco === 'QUEDA_EMERGENCIA');
      case 'ATENCAO': return all.filter(p => p.nivelRisco === 'MEDIO_AMARELO'    || p.nivelRisco === 'ALTO_LARANJA');
      case 'ESTAVEL': return all.filter(p => p.nivelRisco === 'BAIXO_VERDE');
      default:        return all;
    }
  });

  ngOnInit(): void {
    // Load patients from backend and hydrate monitor with default state
    this.loadPacientesFromBackend();

    this.monitor.newAlert$.subscribe(a => {
      this.alertLog.update(log => [
        { ts: new Date(), text: `[${a.leito ?? a.nomePaciente ?? '?'}] ${a.mensagem}`, level: a.severidade === 'EMERGENCIA' ? 'critical' : a.severidade === 'URGENTE' ? 'warn' : 'info' },
        ...log,
      ].slice(0, 50));
    });
  }

  setFilter(key: FilterKey): void {
    this.activeFilter.set(key);
  }

  trackById(_: number, p: PatientMonitorState): number {
    return p.pacienteId;
  }

  clearAlertLog(): void {
    this.alertLog.set([]);
  }

  reloadPainel(): void {
    this.loadPacientesFromBackend();
    this.sinalVitalService.painel().subscribe(lista =>
      lista.forEach(sv => this.monitor.hydrateFromRest(sv as Parameters<typeof this.monitor.hydrateFromRest>[0]))
    );
  }

  private loadPacientesFromBackend(): void {
    this.pacienteService.listar().subscribe(pacientes => {
      this.allPacientes.set(pacientes);
      // Hydrate monitor with patients that don't have vital signs yet
      pacientes.forEach(p => {
        const existing = this.monitor.patients().get(p.id);
        if (!existing) {
          this.monitor.hydrateFromRest({
            paciente: { id: p.id, nome: p.nome, numeroLeito: p.numeroLeito },
            deviceId: p.deviceId ?? '—',
            freqRespiratoria: 0,
            spo2: 0,
            pas: 0,
            pad: 0,
            freqCardiaca: 0,
            temperatura: 0,
            nivelConsciencia: 'A',
            news2Score: 0,
            nivelRisco: 'BAIXO_VERDE',
            quedaDetectada: false,
          });
        }
      });

      // Also select first patient for simulator if not already selected
      if (this.selectedPacienteId === 0 && pacientes.length > 0) {
        this.selectedPacienteId = pacientes[0].id;
        // Set deviceId from selected patient
        if (pacientes[0].deviceId) {
          this.sim['deviceId'] = pacientes[0].deviceId;
        }
      }
    });
  }

  async enviarLeitura(overrides?: Record<string, string | number | boolean>): Promise<void> {
    // Use selected patient's deviceId
    const selPaciente = this.allPacientes().find(p => p.id === Number(this.selectedPacienteId));
    const deviceId = selPaciente?.deviceId ?? String(this.sim['deviceId']);

    const payload: Record<string, string | number | boolean> = {
      ...this.sim,
      ...overrides,
      deviceId,
      suplementoO2: false,
      quedaFlag: false,
    };
    this.simResponse.set('Enviando…');
    this.simError.set(false);
    try {
      const res = await fetch(`${this.backendUrl}/api/sinais-vitais`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      this.simResponse.set(JSON.stringify(data, null, 2));
      // Hydrate monitor directly from response
      this.monitor.hydrateFromRest({
        paciente: {
          id: selPaciente?.id ?? data.sinalVitalId,
          nome: selPaciente?.nome ?? deviceId,
          numeroLeito: selPaciente?.numeroLeito ?? '?',
        },
        deviceId: deviceId,
        freqRespiratoria: Number(payload['freqRespiratoria']),
        spo2: Number(payload['spo2']),
        pas: Number(payload['pas']),
        pad: Number(payload['pad']),
        freqCardiaca: Number(payload['freqCardiaca']),
        temperatura: Number(payload['temperatura']),
        nivelConsciencia: String(payload['nivelConsciencia']) as 'A',
        news2Score: data.news2Score,
        nivelRisco: data.nivelRisco,
        quedaDetectada: data.quedaDetectada,
      });
    } catch (e) {
      this.simError.set(true);
      this.simResponse.set(`Erro: ${(e as Error).message}\n\nVerifique se o backend está em ${this.backendUrl}`);
    }
  }

  simularDeteriorizacao(): void {
    void this.enviarLeitura({ freqRespiratoria: 28, spo2: 87, pas: 88, pad: 55, freqCardiaca: 135, temperatura: 39.4, nivelConsciencia: 'C', aceleracaoQueda: 1.0 });
  }

  simularQueda(): void {
    void this.enviarLeitura({ freqRespiratoria: 22, spo2: 91, pas: 80, pad: 50, freqCardiaca: 140, temperatura: 36.5, nivelConsciencia: 'U', aceleracaoQueda: 22.5, quedaFlag: true });
  }

  toggleStream(): void {
    if (this.streaming()) {
      if (this.streamInterval) clearInterval(this.streamInterval);
      this.streamInterval = null;
      this.streaming.set(false);
    } else {
      this.streaming.set(true);
      this.streamInterval = setInterval(() => {
        const overrides: Record<string, number> = {
          freqCardiaca:     Math.max(40,  Math.min(180, Number(this.sim['freqCardiaca'])     + Math.round((Math.random() - 0.5) * 8))),
          spo2:             Math.max(80,  Math.min(100, Math.round(Number(this.sim['spo2'])  + (Math.random() - 0.5) * 2))),
          temperatura:      Math.max(33,  Math.min(42,  Math.round((Number(this.sim['temperatura']) + (Math.random() - 0.5) * 0.3) * 10) / 10)),
          freqRespiratoria: Math.max(10,  Math.min(35,  Number(this.sim['freqRespiratoria']) + Math.round((Math.random() - 0.5) * 4))),
        };
        void this.enviarLeitura(overrides);
      }, 5000);
    }
  }
}
