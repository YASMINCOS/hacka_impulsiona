import { Component, OnInit, inject, signal, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TriagemService } from '../../core/services/triagem.service';
import { PacienteService } from '../../core/services/paciente.service';
import { Paciente, TriagemRequest, ClassificacaoManchester, MANCHESTER_CONFIG } from '../../core/models/domain.models';

@Component({
  selector: 'app-triage-form',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-[800px] space-y-5">

      <!-- Breadcrumb -->
      <div class="flex items-center gap-2 text-sm text-canvas-400">
        <a routerLink="/dashboard" class="hover:text-primary-600 transition-colors font-medium flex items-center gap-1.5">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
          Dashboard
        </a>
        <span class="text-canvas-300">/</span>
        <a [routerLink]="['/pacientes', id]" class="hover:text-primary-600 transition-colors font-medium">
          {{ paciente()?.nome ?? 'Paciente' }}
        </a>
        <span class="text-canvas-300">/</span>
        <span class="text-canvas-600">Nova Triagem</span>
      </div>

      <!-- Title -->
      <div>
        <h1 class="font-display font-bold text-canvas-900 text-2xl leading-none">Registro de Triagem</h1>
        <p class="text-canvas-500 text-sm mt-1">Classificação de Manchester + sinais vitais iniciais</p>
      </div>

      <!-- Form card -->
      <div class="card p-6 space-y-6">

        <!-- Manchester Classification -->
        <div>
          <label class="section-heading block mb-3">Classificação Manchester</label>
          <div class="grid grid-cols-5 gap-2">
            <button *ngFor="let m of manchesterOptions"
              (click)="form.classificacaoManchester = m.key"
              [style.borderColor]="form.classificacaoManchester === m.key ? m.color : ''"
              [style.backgroundColor]="form.classificacaoManchester === m.key ? m.color + '15' : ''"
              [style.color]="form.classificacaoManchester === m.key ? m.color : ''"
              class="flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 border-canvas-200
                     text-canvas-500 cursor-pointer transition-all duration-150 hover:border-canvas-300 text-sm font-semibold">
              <div class="w-4 h-4 rounded-full" [style.background]="m.color"></div>
              {{ m.key }}
              <span class="text-[10px] font-normal font-mono opacity-70">{{ m.label }}</span>
            </button>
          </div>
        </div>

        <!-- Queixa + Escala de dor -->
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="section-heading block mb-2">Queixa Principal *</label>
            <input [(ngModel)]="form.queixaPrincipal" type="text" class="input"
              placeholder="Ex: Dor torácica intensa">
          </div>
          <div>
            <label class="section-heading block mb-2">Escala de Dor (0–10)</label>
            <div class="flex items-center gap-3">
              <input [(ngModel)]="form.escalaDor" type="range" min="0" max="10" step="1"
                class="flex-1 accent-primary-600">
              <span class="font-mono font-bold text-lg w-8 text-center"
                [class]="form.escalaDor >= 8 ? 'text-status-red' : form.escalaDor >= 5 ? 'text-status-orange' : form.escalaDor >= 3 ? 'text-status-yellow' : 'text-status-green'">
                {{ form.escalaDor }}
              </span>
            </div>
          </div>
        </div>

        <!-- Sinais vitais iniciais -->
        <div>
          <label class="section-heading block mb-3">Sinais Vitais Iniciais</label>
          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">PA Inicial</label>
              <input [(ngModel)]="form.paInicial" type="text" class="input font-mono"
                placeholder="120/80">
            </div>
            <div>
              <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">FC (bpm)</label>
              <input [(ngModel)]="form.fcInicial" type="number" class="input font-mono">
            </div>
            <div>
              <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">FR (resp/min)</label>
              <input [(ngModel)]="form.frInicial" type="number" class="input font-mono">
            </div>
            <div>
              <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Temperatura (°C)</label>
              <input [(ngModel)]="form.tempInicial" type="number" step="0.1" class="input font-mono">
            </div>
            <div>
              <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">SpO2 (%)</label>
              <input [(ngModel)]="form.spo2Inicial" type="number" step="0.5" class="input font-mono">
            </div>
            <div>
              <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Enfermeiro *</label>
              <input [(ngModel)]="form.enfermeiroResponsavel" type="text" class="input"
                placeholder="Nome do enfermeiro">
            </div>
          </div>
        </div>

        <!-- Comorbidades + Medicamentos -->
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="section-heading block mb-2">Comorbidades</label>
            <textarea [(ngModel)]="form.comorbidades" rows="3" class="input resize-none"
              placeholder="Ex: HAS, DM2, DPOC…"></textarea>
          </div>
          <div>
            <label class="section-heading block mb-2">Medicamentos em Uso</label>
            <textarea [(ngModel)]="form.medicamentosUso" rows="3" class="input resize-none"
              placeholder="Ex: Metformina 850mg, Enalapril 10mg…"></textarea>
          </div>
        </div>

        <!-- Error -->
        <div *ngIf="error()" class="bg-status-red/8 border border-status-red/20 rounded-lg px-4 py-3 text-status-red text-sm font-mono animate-fade-in">
          {{ error() }}
        </div>

        <!-- Actions -->
        <div class="flex items-center gap-3 pt-2">
          <button (click)="salvar()" [disabled]="saving()"
            class="btn-primary gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
            <svg *ngIf="saving()" class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
            <svg *ngIf="!saving()" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            {{ saving() ? 'Registrando…' : 'Registrar Triagem' }}
          </button>
          <a [routerLink]="['/pacientes', id]" class="btn-secondary">Cancelar</a>
        </div>
      </div>
    </div>
  `,
})
export class TriageFormComponent implements OnInit {
  @Input() id!: string;

  private triagemService = inject(TriagemService);
  private pacienteService = inject(PacienteService);
  private router = inject(Router);

  readonly paciente = signal<Paciente | null>(null);
  readonly saving = signal(false);
  readonly error = signal('');

  form: TriagemRequest & Partial<Pick<TriagemRequest, 'comorbidades' | 'medicamentosUso'>> = {
    pacienteId: 0,
    classificacaoManchester: 'AMARELO',
    queixaPrincipal: '',
    escalaDor: 0,
    paInicial: '',
    fcInicial: 75,
    frInicial: 18,
    tempInicial: 36.8,
    spo2Inicial: 97,
    enfermeiroResponsavel: '',
    comorbidades: '',
    medicamentosUso: '',
  };

  manchesterOptions = Object.entries(MANCHESTER_CONFIG).map(([key, v]) => ({
    key: key as ClassificacaoManchester,
    label: v.label,
    color: v.color,
  }));

  ngOnInit(): void {
    this.pacienteService.buscar(Number(this.id)).subscribe(p => this.paciente.set(p));
  }

  salvar(): void {
    if (!this.form.queixaPrincipal || !this.form.enfermeiroResponsavel) {
      this.error.set('Preencha os campos obrigatórios: Queixa Principal e Enfermeiro.');
      return;
    }
    this.saving.set(true);
    this.error.set('');

    const req: TriagemRequest = {
      pacienteId:              Number(this.id),
      queixaPrincipal:         this.form.queixaPrincipal,
      classificacaoManchester: this.form.classificacaoManchester,
      paInicial:               this.form.paInicial,
      fcInicial:               this.form.fcInicial,
      frInicial:               this.form.frInicial,
      tempInicial:             this.form.tempInicial,
      spo2Inicial:             this.form.spo2Inicial,
      escalaDor:               this.form.escalaDor,
      comorbidades:            this.form.comorbidades,
      medicamentosUso:         this.form.medicamentosUso,
      enfermeiroResponsavel:   this.form.enfermeiroResponsavel,
    };

    this.triagemService.registrar(req).subscribe({
      next: () => this.router.navigate(['/pacientes', this.id]),
      error: e => {
        this.error.set(`Erro ao registrar: ${e.message}`);
        this.saving.set(false);
      },
    });
  }
}
