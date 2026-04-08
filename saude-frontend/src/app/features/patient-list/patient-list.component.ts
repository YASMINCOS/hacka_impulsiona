import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PacienteService } from '../../core/services/paciente.service';
import { Paciente } from '../../core/models/domain.models';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="p-6 space-y-5 max-w-[1200px]">

      <!-- Page title -->
      <div class="flex items-end justify-between">
        <div>
          <h1 class="font-display font-bold text-canvas-900 text-2xl leading-none">Pacientes</h1>
          <p class="text-canvas-500 text-sm mt-1">Cadastro e gerenciamento</p>
        </div>
        <div class="flex gap-2">
          <button (click)="showForm.set(!showForm())" class="btn-primary text-xs gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            Novo Paciente
          </button>
          <button (click)="loadPacientes()" class="btn-secondary text-xs gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            Atualizar
          </button>
        </div>
      </div>

      <!-- Cadastro form -->
      <div *ngIf="showForm()" class="card p-5 space-y-4 animate-fade-in border-l-4 border-primary-500">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-semibold text-canvas-900">Cadastrar Novo Paciente</h3>
          <button (click)="showForm.set(false)" class="text-canvas-400 hover:text-canvas-600 transition-colors">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
        <div class="grid grid-cols-3 gap-4">
          <div class="col-span-2">
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Nome Completo *</label>
            <input [(ngModel)]="novoPaciente.nome" type="text" class="input" placeholder="Nome do paciente">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Sexo</label>
            <select [(ngModel)]="novoPaciente.sexo" class="input">
              <option value="">Selecione…</option>
              <option value="M">Masculino</option>
              <option value="F">Feminino</option>
            </select>
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Número do Leito *</label>
            <input [(ngModel)]="novoPaciente.numeroLeito" type="text" class="input font-mono" placeholder="Ex: A-101">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Ala Hospitalar</label>
            <input [(ngModel)]="novoPaciente.alaHospitalar" type="text" class="input" placeholder="Ex: UTI, Enfermaria">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Data de Nascimento</label>
            <input [(ngModel)]="novoPaciente.dataNascimento" type="date" class="input font-mono">
          </div>
          <div class="col-span-3">
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Diagnóstico Principal</label>
            <input [(ngModel)]="novoPaciente.diagnosticoPrincipal" type="text" class="input" placeholder="Ex: Pneumonia, Fratura de fêmur">
          </div>
        </div>
        <div *ngIf="formError()" class="text-status-red text-sm font-mono animate-fade-in">{{ formError() }}</div>
        <div *ngIf="formSuccess()" class="text-status-green text-sm font-mono animate-fade-in">{{ formSuccess() }}</div>
        <button (click)="criarPaciente()" [disabled]="saving()" class="btn-primary text-xs gap-1.5 disabled:opacity-50">
          <svg *ngIf="saving()" class="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          {{ saving() ? 'Salvando…' : 'Cadastrar Paciente' }}
        </button>
      </div>

      <!-- Search -->
      <div class="relative">
        <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-canvas-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input [(ngModel)]="searchTerm" type="text" placeholder="Buscar por nome, leito ou diagnóstico…"
          class="input pl-10 py-2.5">
      </div>

      <!-- Loading -->
      <div *ngIf="loading()" class="flex items-center justify-center py-24 text-canvas-400 font-mono text-sm gap-3">
        <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        Carregando pacientes…
      </div>

      <!-- Error -->
      <div *ngIf="error()" class="bg-status-red/8 border border-status-red/20 rounded-xl px-5 py-4 flex items-center gap-3 animate-fade-in">
        <svg class="w-5 h-5 text-status-red flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        <div>
          <p class="text-status-red text-sm font-semibold">Erro ao carregar pacientes</p>
          <p class="text-canvas-500 text-xs mt-0.5">{{ error() }}</p>
        </div>
        <button (click)="loadPacientes()" class="ml-auto btn-secondary text-xs py-1.5">Tentar novamente</button>
      </div>

      <!-- Table -->
      <div *ngIf="!loading() && !error()" class="card overflow-hidden animate-fade-in">
        <div class="px-5 py-3 border-b border-canvas-100 flex items-center justify-between">
          <span class="section-heading">
            {{ filtered().length }} paciente{{ filtered().length !== 1 ? 's' : '' }}
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="data-table" id="patients-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Leito</th>
                <th>Ala</th>
                <th>Diagnóstico</th>
                <th>Device</th>
                <th class="text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of filtered(); trackBy: trackById" class="group">
                <td>
                  <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-lg bg-primary-600/10 border border-primary-200 flex items-center justify-center flex-shrink-0">
                      <span class="font-display font-bold text-primary-600 text-sm">{{ p.nome.charAt(0) }}</span>
                    </div>
                    <div>
                      <span class="font-semibold text-canvas-900">{{ p.nome }}</span>
                      <span *ngIf="p.cpf" class="block text-[10px] font-mono text-canvas-400">{{ p.cpf }}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span class="font-mono text-canvas-600">{{ p.numeroLeito }}</span>
                </td>
                <td>
                  <span class="text-canvas-600">{{ p.alaHospitalar ?? '—' }}</span>
                </td>
                <td>
                  <span class="text-canvas-600 text-sm">{{ p.diagnosticoPrincipal ?? '—' }}</span>
                </td>
                <td>
                  <span class="text-xs font-mono text-canvas-400">{{ p.deviceId ?? '—' }}</span>
                </td>
                <td class="text-right">
                  <div class="flex items-center gap-2 justify-end">
                    <a [routerLink]="['/pacientes', p.id]"
                      class="text-xs text-primary-600 font-semibold hover:text-primary-700 transition-colors inline-flex items-center gap-1">
                      Ver detalhes
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                    </a>
                    <a [routerLink]="['/triagem', p.id]"
                      class="text-xs text-canvas-500 font-medium hover:text-canvas-700 transition-colors">
                      Triagem
                    </a>
                  </div>
                </td>
              </tr>
              <tr *ngIf="filtered().length === 0 && pacientes().length > 0">
                <td colspan="6" class="text-center py-12 text-canvas-400">
                  <svg class="w-8 h-8 mx-auto opacity-30 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  <p class="font-mono text-sm">Nenhum resultado para "{{ searchTerm }}"</p>
                </td>
              </tr>
              <tr *ngIf="pacientes().length === 0">
                <td colspan="6" class="text-center py-12 text-canvas-400">
                  <svg class="w-8 h-8 mx-auto opacity-30 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                  <p class="font-mono text-sm">Nenhum paciente cadastrado</p>
                  <p class="text-xs mt-1">Use o botão "Novo Paciente" acima para cadastrar</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `,
})
export class PatientListComponent implements OnInit {
  private pacienteService = inject(PacienteService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly pacientes = signal<Paciente[]>([]);
  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly formError = signal('');
  readonly formSuccess = signal('');
  searchTerm = '';

  novoPaciente: Partial<Paciente> = {
    nome: '', numeroLeito: '', alaHospitalar: '', diagnosticoPrincipal: '', sexo: '', dataNascimento: '',
  };

  readonly filtered = computed(() => {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.pacientes();
    return this.pacientes().filter(p =>
      p.nome.toLowerCase().includes(term) ||
      p.numeroLeito.toLowerCase().includes(term) ||
      (p.diagnosticoPrincipal?.toLowerCase().includes(term)) ||
      (p.alaHospitalar?.toLowerCase().includes(term)) ||
      (p.cpf?.includes(term))
    );
  });

  ngOnInit(): void {
    this.loadPacientes();
  }

  loadPacientes(): void {
    this.loading.set(true);
    this.error.set('');
    this.pacienteService.listar().subscribe({
      next: lista => {
        this.pacientes.set(lista);
        this.loading.set(false);
      },
      error: e => {
        this.error.set(e.message ?? 'Não foi possível conectar ao backend');
        this.loading.set(false);
      },
    });
  }

  criarPaciente(): void {
    if (!this.novoPaciente.nome?.trim() || !this.novoPaciente.numeroLeito?.trim()) {
      this.formError.set('Nome e Número do Leito são obrigatórios');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.formSuccess.set('');
    // Backend espera LocalDateTime — converter date "2021-02-26" → "2021-02-26T00:00:00"
    const dados = { ...this.novoPaciente };
    if (dados.dataNascimento && !dados.dataNascimento.includes('T')) {
      dados.dataNascimento = dados.dataNascimento + 'T00:00:00';
    }
    this.pacienteService.criar(dados).subscribe({
      next: () => {
        this.formSuccess.set('Paciente cadastrado com sucesso!');
        this.novoPaciente = { nome: '', numeroLeito: '', alaHospitalar: '', diagnosticoPrincipal: '', sexo: '', dataNascimento: '' };
        this.saving.set(false);
        this.loadPacientes();
        setTimeout(() => this.formSuccess.set(''), 3000);
      },
      error: e => {
        this.formError.set(typeof e.error === 'string' ? e.error : e.message ?? 'Erro ao cadastrar');
        this.saving.set(false);
      },
    });
  }

  trackById(_: number, p: Paciente): number {
    return p.id;
  }
}
