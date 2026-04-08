import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PulseiraService } from '../../core/services/pulseira.service';
import { PacienteService } from '../../core/services/paciente.service';
import {
  Pulseira, Paciente, CadastroPulseiraRequest, VincularPulseiraRequest,
  StatusPulseira, STATUS_PULSEIRA_CONFIG,
} from '../../core/models/domain.models';

type StatusFilter = 'TODOS' | StatusPulseira;

@Component({
  selector: 'app-pulseira-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 space-y-5 max-w-[1200px]">

      <!-- Page title -->
      <div class="flex items-end justify-between">
        <div>
          <h1 class="font-display font-bold text-canvas-900 text-2xl leading-none">Pulseiras IoT</h1>
          <p class="text-canvas-500 text-sm mt-1">Gestão de dispositivos e vinculação com pacientes</p>
        </div>
        <div class="flex gap-2">
          <button (click)="showCadastro.set(!showCadastro())" class="btn-primary text-xs gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            Nova Pulseira
          </button>
          <button (click)="showVincular.set(!showVincular())" class="btn-secondary text-xs gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            Vincular
          </button>
          <button (click)="load()" class="btn-secondary text-xs gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            Atualizar
          </button>
        </div>
      </div>

      <!-- Cadastro form -->
      <div *ngIf="showCadastro()" class="card p-5 space-y-4 animate-fade-in border-l-4 border-primary-500">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-semibold text-canvas-900">Cadastrar Nova Pulseira</h3>
          <button (click)="showCadastro.set(false)" class="text-canvas-400 hover:text-canvas-600 transition-colors">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Código *</label>
            <input [(ngModel)]="novaPulseira.codigo" type="text" class="input font-mono"
              placeholder="Ex: PULSEIRA-001 ou MAC address">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Descrição</label>
            <input [(ngModel)]="novaPulseira.descricao" type="text" class="input"
              placeholder="Descrição para identificação">
          </div>
        </div>
        <div *ngIf="cadastroError()" class="text-status-red text-sm font-mono animate-fade-in">{{ cadastroError() }}</div>
        <div *ngIf="cadastroSuccess()" class="text-status-green text-sm font-mono animate-fade-in">{{ cadastroSuccess() }}</div>
        <button (click)="cadastrar()" [disabled]="saving()" class="btn-primary text-xs gap-1.5 disabled:opacity-50">
          <svg *ngIf="saving()" class="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          {{ saving() ? 'Salvando…' : 'Cadastrar Pulseira' }}
        </button>
      </div>

      <!-- Vincular form -->
      <div *ngIf="showVincular()" class="card p-5 space-y-4 animate-fade-in border-l-4 border-status-blue">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-semibold text-canvas-900">Vincular Pulseira ao Paciente</h3>
          <button (click)="showVincular.set(false)" class="text-canvas-400 hover:text-canvas-600 transition-colors">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
        <div class="grid grid-cols-3 gap-4">
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Código da Pulseira *</label>
            <input [(ngModel)]="vincReq.codigoPulseira" type="text" class="input font-mono"
              placeholder="PULSEIRA-001">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Paciente *</label>
            <select [(ngModel)]="vincReq.pacienteId" class="input font-mono">
              <option [ngValue]="0">Selecione…</option>
              <option *ngFor="let p of pacientes()" [ngValue]="p.id">{{ p.nome }} (Leito {{ p.numeroLeito }})</option>
            </select>
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Responsável</label>
            <input [(ngModel)]="vincReq.vinculadoPor" type="text" class="input"
              placeholder="CRM ou COREN">
          </div>
        </div>
        <div *ngIf="vincError()" class="text-status-red text-sm font-mono animate-fade-in">{{ vincError() }}</div>
        <div *ngIf="vincSuccess()" class="text-status-green text-sm font-mono animate-fade-in">{{ vincSuccess() }}</div>
        <button (click)="vincular()" [disabled]="saving()" class="btn-primary text-xs gap-1.5 disabled:opacity-50">
          {{ saving() ? 'Vinculando…' : 'Vincular Pulseira' }}
        </button>
      </div>

      <!-- Filter -->
      <div class="flex items-center gap-1.5 bg-white border border-canvas-200 rounded-lg p-1 w-fit">
        <button *ngFor="let f of statusFilters" (click)="activeFilter.set(f.key)"
          [class]="activeFilter() === f.key
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-canvas-500 hover:text-canvas-700'"
          class="text-xs font-mono font-semibold px-3 py-1.5 rounded-md transition-all duration-150">
          {{ f.label }}
        </button>
      </div>

      <!-- Loading -->
      <div *ngIf="loading()" class="flex items-center justify-center py-24 text-canvas-400 font-mono text-sm gap-3">
        <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        Carregando pulseiras…
      </div>

      <!-- Error -->
      <div *ngIf="error()" class="bg-status-red/8 border border-status-red/20 rounded-xl px-5 py-4 flex items-center gap-3 animate-fade-in">
        <svg class="w-5 h-5 text-status-red flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        <div>
          <p class="text-status-red text-sm font-semibold">Erro ao carregar pulseiras</p>
          <p class="text-canvas-500 text-xs mt-0.5">{{ error() }}</p>
        </div>
        <button (click)="load()" class="ml-auto btn-secondary text-xs py-1.5">Tentar novamente</button>
      </div>

      <!-- Table -->
      <div *ngIf="!loading() && !error()" class="card overflow-hidden animate-fade-in">
        <div class="px-5 py-3 border-b border-canvas-100 flex items-center justify-between">
          <span class="section-heading">
            {{ filtered().length }} pulseira{{ filtered().length !== 1 ? 's' : '' }}
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="data-table" id="pulseiras-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Descrição</th>
                <th>Status</th>
                <th>Paciente Vinculado</th>
                <th>Vinculado Por</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of filtered(); trackBy: trackById" class="group">
                <td>
                  <span class="font-mono font-semibold text-canvas-900">{{ p.codigo }}</span>
                </td>
                <td>
                  <span class="text-canvas-600 text-sm">{{ p.descricao ?? '—' }}</span>
                </td>
                <td>
                  <span [class]="statusConfig[p.status].badgeClass" class="badge">
                    {{ statusConfig[p.status].label }}
                  </span>
                </td>
                <td>
                  <span *ngIf="getPacienteNome(p)" class="text-canvas-800 font-medium">
                    {{ getPacienteNome(p) }}
                    <span class="text-canvas-400 font-mono text-xs ml-1">(Leito {{ getPacienteLeito(p) }})</span>
                  </span>
                  <span *ngIf="!getPacienteNome(p)" class="text-canvas-400 text-sm">—</span>
                </td>
                <td>
                  <span class="text-canvas-500 font-mono text-sm">{{ p.vinculadoPor ?? '—' }}</span>
                </td>
              </tr>
              <tr *ngIf="filtered().length === 0 && pulseiras().length > 0">
                <td colspan="5" class="text-center py-12 text-canvas-400">
                  <p class="font-mono text-sm">Nenhuma pulseira neste status</p>
                </td>
              </tr>
              <tr *ngIf="pulseiras().length === 0">
                <td colspan="5" class="text-center py-12 text-canvas-400">
                  <svg class="w-8 h-8 mx-auto opacity-30 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="8" cy="12" r="1"/><circle cx="16" cy="12" r="1"/></svg>
                  <p class="font-mono text-sm">Nenhuma pulseira cadastrada</p>
                  <p class="text-xs mt-1">Use o botão "Nova Pulseira" para cadastrar</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `,
})
export class PulseiraListComponent implements OnInit {
  private pulseiraService = inject(PulseiraService);
  private pacienteService = inject(PacienteService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly pulseiras = signal<Pulseira[]>([]);
  readonly pacientes = signal<Paciente[]>([]);
  readonly saving = signal(false);
  readonly showCadastro = signal(false);
  readonly showVincular = signal(false);
  readonly cadastroError = signal('');
  readonly cadastroSuccess = signal('');
  readonly vincError = signal('');
  readonly vincSuccess = signal('');
  readonly activeFilter = signal<StatusFilter>('TODOS');

  statusConfig = STATUS_PULSEIRA_CONFIG;

  novaPulseira: CadastroPulseiraRequest = { codigo: '', descricao: '' };
  vincReq: VincularPulseiraRequest = { pacienteId: 0, codigoPulseira: '', vinculadoPor: '' };

  statusFilters: { key: StatusFilter; label: string }[] = [
    { key: 'TODOS',      label: 'Todas' },
    { key: 'DISPONIVEL', label: 'Disponíveis' },
    { key: 'EM_USO',     label: 'Em Uso' },
    { key: 'MANUTENCAO', label: 'Manutenção' },
  ];

  readonly filtered = computed(() => {
    const f = this.activeFilter();
    const all = this.pulseiras();
    return f === 'TODOS' ? all : all.filter(p => p.status === f);
  });

  ngOnInit(): void {
    this.load();
    this.pacienteService.listar().subscribe(p => this.pacientes.set(p));
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.pulseiraService.listarTodas().subscribe({
      next: list => { this.pulseiras.set(list); this.loading.set(false); },
      error: e => { this.error.set(e.message ?? 'Não foi possível conectar ao backend'); this.loading.set(false); },
    });
  }

  cadastrar(): void {
    if (!this.novaPulseira.codigo.trim()) {
      this.cadastroError.set('Código é obrigatório');
      return;
    }
    this.saving.set(true);
    this.cadastroError.set('');
    this.cadastroSuccess.set('');
    this.pulseiraService.cadastrar(this.novaPulseira).subscribe({
      next: () => {
        this.cadastroSuccess.set('Pulseira cadastrada com sucesso!');
        this.novaPulseira = { codigo: '', descricao: '' };
        this.saving.set(false);
        this.load();
        setTimeout(() => this.cadastroSuccess.set(''), 3000);
      },
      error: e => {
        this.cadastroError.set(typeof e.error === 'string' ? e.error : e.message ?? 'Erro ao cadastrar');
        this.saving.set(false);
      },
    });
  }

  vincular(): void {
    if (!this.vincReq.codigoPulseira.trim() || !this.vincReq.pacienteId) {
      this.vincError.set('Selecione o paciente e informe o código da pulseira');
      return;
    }
    this.saving.set(true);
    this.vincError.set('');
    this.vincSuccess.set('');
    this.pulseiraService.vincular(this.vincReq).subscribe({
      next: () => {
        this.vincSuccess.set('Pulseira vinculada com sucesso!');
        this.vincReq = { pacienteId: 0, codigoPulseira: '', vinculadoPor: '' };
        this.saving.set(false);
        this.load();
        setTimeout(() => this.vincSuccess.set(''), 3000);
      },
      error: e => {
        this.vincError.set(typeof e.error === 'string' ? e.error : e.message ?? 'Erro ao vincular');
        this.saving.set(false);
      },
    });
  }

  getPacienteNome(p: Pulseira): string | null {
    if (p.pacienteVinculado?.nome) return p.pacienteVinculado.nome;
    const pac = this.pacientes().find(pac => pac.id === (p as any).pacienteId);
    return pac?.nome ?? null;
  }

  getPacienteLeito(p: Pulseira): string {
    if (p.pacienteVinculado?.numeroLeito) return p.pacienteVinculado.numeroLeito;
    const pac = this.pacientes().find(pac => pac.id === (p as any).pacienteId);
    return pac?.numeroLeito ?? '—';
  }

  trackById(_: number, p: Pulseira): number {
    return p.id;
  }
}
