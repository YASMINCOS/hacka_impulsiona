import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UsuarioService } from '../../core/services/usuario.service';
import {
  Usuario, CadastroUsuarioRequest, PerfilUsuario, PERFIL_CONFIG,
} from '../../core/models/domain.models';

@Component({
  selector: 'app-usuario-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 space-y-5 max-w-[1200px]">

      <!-- Page title -->
      <div class="flex items-end justify-between">
        <div>
          <h1 class="font-display font-bold text-canvas-900 text-2xl leading-none">Usuários</h1>
          <p class="text-canvas-500 text-sm mt-1">Médicos, enfermeiros e administradores</p>
        </div>
        <div class="flex gap-2">
          <button (click)="showForm.set(!showForm())" class="btn-primary text-xs gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            Novo Usuário
          </button>
          <button (click)="load()" class="btn-secondary text-xs gap-1.5">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            Atualizar
          </button>
        </div>
      </div>

      <!-- Cadastro form -->
      <div *ngIf="showForm()" class="card p-5 space-y-4 animate-fade-in border-l-4 border-primary-500">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-semibold text-canvas-900">Cadastrar Novo Usuário</h3>
          <button (click)="showForm.set(false)" class="text-canvas-400 hover:text-canvas-600 transition-colors">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Nome Completo *</label>
            <input [(ngModel)]="form.nome" type="text" class="input" placeholder="Dr. João Silva">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Login *</label>
            <input [(ngModel)]="form.login" type="text" class="input font-mono" placeholder="joao.silva@hospital.com">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Senha *</label>
            <input [(ngModel)]="form.senha" type="password" class="input" placeholder="••••••••">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Registro Profissional</label>
            <input [(ngModel)]="form.registroProfissional" type="text" class="input font-mono" placeholder="CRM-12345 ou COREN-12345">
          </div>
          <div>
            <label class="text-xs text-canvas-400 font-mono uppercase tracking-wider block mb-1.5">Perfil *</label>
            <select [(ngModel)]="form.perfil" class="input">
              <option value="">Selecione…</option>
              <option *ngFor="let p of perfilOptions" [value]="p.key">{{ p.label }}</option>
            </select>
          </div>
        </div>
        <div *ngIf="formError()" class="text-status-red text-sm font-mono animate-fade-in">{{ formError() }}</div>
        <div *ngIf="formSuccess()" class="text-status-green text-sm font-mono animate-fade-in">{{ formSuccess() }}</div>
        <button (click)="cadastrar()" [disabled]="saving()" class="btn-primary text-xs gap-1.5 disabled:opacity-50">
          <svg *ngIf="saving()" class="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          {{ saving() ? 'Salvando…' : 'Cadastrar Usuário' }}
        </button>
      </div>

      <!-- Search -->
      <div class="relative">
        <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-canvas-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input [(ngModel)]="searchTerm" type="text" placeholder="Buscar por nome, login ou registro…"
          class="input pl-10 py-2.5">
      </div>

      <!-- Loading -->
      <div *ngIf="loading()" class="flex items-center justify-center py-24 text-canvas-400 font-mono text-sm gap-3">
        <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        Carregando usuários…
      </div>

      <!-- Error -->
      <div *ngIf="error()" class="bg-status-red/8 border border-status-red/20 rounded-xl px-5 py-4 flex items-center gap-3 animate-fade-in">
        <svg class="w-5 h-5 text-status-red flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        <div>
          <p class="text-status-red text-sm font-semibold">Erro ao carregar usuários</p>
          <p class="text-canvas-500 text-xs mt-0.5">{{ error() }}</p>
        </div>
        <button (click)="load()" class="ml-auto btn-secondary text-xs py-1.5">Tentar novamente</button>
      </div>

      <!-- Table -->
      <div *ngIf="!loading() && !error()" class="card overflow-hidden animate-fade-in">
        <div class="px-5 py-3 border-b border-canvas-100 flex items-center justify-between">
          <span class="section-heading">
            {{ filtered().length }} usuário{{ filtered().length !== 1 ? 's' : '' }}
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="data-table" id="usuarios-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Login</th>
                <th>Registro</th>
                <th>Perfil</th>
                <th>Status</th>
                <th class="text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of filtered(); trackBy: trackById" class="group">
                <td>
                  <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      [class]="u.ativo ? 'bg-primary-600/10 border border-primary-200' : 'bg-canvas-100 border border-canvas-200'">
                      <span class="font-display font-bold text-sm"
                        [class]="u.ativo ? 'text-primary-600' : 'text-canvas-400'">{{ u.nome.charAt(0) }}</span>
                    </div>
                    <span class="font-semibold" [class]="u.ativo ? 'text-canvas-900' : 'text-canvas-400'">{{ u.nome }}</span>
                  </div>
                </td>
                <td>
                  <span class="font-mono text-canvas-600 text-sm">{{ u.login }}</span>
                </td>
                <td>
                  <span class="font-mono text-canvas-500 text-sm">{{ u.registroProfissional ?? '—' }}</span>
                </td>
                <td>
                  <span [class]="perfilConfig[u.perfil]?.badgeClass ?? 'badge-gray'" class="badge">
                    {{ perfilConfig[u.perfil]?.label ?? u.perfil }}
                  </span>
                </td>
                <td>
                  <span *ngIf="u.ativo" class="badge badge-green">Ativo</span>
                  <span *ngIf="!u.ativo" class="badge bg-canvas-100 text-canvas-400 border-canvas-200">Inativo</span>
                </td>
                <td class="text-right">
                  <button *ngIf="u.ativo" (click)="inativar(u.id)"
                    class="text-xs text-status-orange font-semibold hover:text-status-red transition-colors">
                    Inativar
                  </button>
                  <span *ngIf="!u.ativo" class="text-xs text-canvas-300">—</span>
                </td>
              </tr>
              <tr *ngIf="filtered().length === 0 && usuarios().length > 0">
                <td colspan="6" class="text-center py-12 text-canvas-400">
                  <p class="font-mono text-sm">Nenhum resultado para "{{ searchTerm }}"</p>
                </td>
              </tr>
              <tr *ngIf="usuarios().length === 0">
                <td colspan="6" class="text-center py-12 text-canvas-400">
                  <svg class="w-8 h-8 mx-auto opacity-30 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                  <p class="font-mono text-sm">Nenhum usuário cadastrado</p>
                  <p class="text-xs mt-1">Use o botão "Novo Usuário" para cadastrar</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `,
})
export class UsuarioListComponent implements OnInit {
  private usuarioService = inject(UsuarioService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly usuarios = signal<Usuario[]>([]);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly formError = signal('');
  readonly formSuccess = signal('');
  searchTerm = '';

  perfilConfig = PERFIL_CONFIG;

  form: CadastroUsuarioRequest = { nome: '', login: '', senha: '', registroProfissional: '', perfil: '' };

  perfilOptions = Object.entries(PERFIL_CONFIG).map(([key, v]) => ({ key, label: v.label }));

  readonly filtered = computed(() => {
    const term = this.searchTerm.toLowerCase().trim();
    const all = this.usuarios();
    if (!term) return all;
    return all.filter(u =>
      u.nome.toLowerCase().includes(term) ||
      u.login.toLowerCase().includes(term) ||
      (u.registroProfissional?.toLowerCase().includes(term))
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.usuarioService.listarTodos().subscribe({
      next: list => { this.usuarios.set(list); this.loading.set(false); },
      error: e => { this.error.set(e.message ?? 'Não foi possível conectar ao backend'); this.loading.set(false); },
    });
  }

  cadastrar(): void {
    if (!this.form.nome.trim() || !this.form.login.trim() || !this.form.senha.trim() || !this.form.perfil) {
      this.formError.set('Preencha todos os campos obrigatórios');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.formSuccess.set('');
    this.usuarioService.cadastrar(this.form).subscribe({
      next: () => {
        this.formSuccess.set('Usuário cadastrado com sucesso!');
        this.form = { nome: '', login: '', senha: '', registroProfissional: '', perfil: '' };
        this.saving.set(false);
        this.load();
        setTimeout(() => this.formSuccess.set(''), 3000);
      },
      error: e => {
        this.formError.set(typeof e.error === 'string' ? e.error : e.message ?? 'Erro ao cadastrar');
        this.saving.set(false);
      },
    });
  }

  inativar(id: number): void {
    this.usuarioService.inativar(id).subscribe({
      next: () => this.load(),
      error: e => alert(typeof e.error === 'string' ? e.error : 'Erro ao inativar'),
    });
  }

  trackById(_: number, u: Usuario): number {
    return u.id;
  }
}
