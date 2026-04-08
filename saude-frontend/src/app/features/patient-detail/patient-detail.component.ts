import { Component, OnInit, inject, signal, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PacienteService } from '../../core/services/paciente.service';
import { SinalVitalService } from '../../core/services/sinal-vital.service';
import { AlertaService } from '../../core/services/alerta.service';
import { TriagemService } from '../../core/services/triagem.service';
import { MonitorService } from '../../core/services/monitor.service';
import { PulseiraService } from '../../core/services/pulseira.service';
import {
  Paciente, SinalVital, Alerta, Triagem, Pulseira,
  RISCO_CONFIG, CONSCIENCIA_LABELS, MANCHESTER_CONFIG,
} from '../../core/models/domain.models';
import { RiskBadgeComponent } from '../../shared/components/risk-badge.component';
import { News2RingComponent } from '../../shared/components/news2-ring.component';

type Tab = 'vitais' | 'historico' | 'triagem' | 'alertas' | 'preditiva';

interface TendenciaVital {
  label: string; valor: string; unidade: string; tendencia: 'subindo' | 'descendo' | 'estavel'; alerta: boolean;
}
interface FatorRisco {
  nome: string; peso: 'alto' | 'medio' | 'baixo';
}
interface PrevisaoDeterioracao {
  horas: number; probabilidade: number;
}
interface Recomendacao {
  icone: string; titulo: string; descricao: string; urgencia: 'alta' | 'media' | 'baixa';
}
interface AnalisePreditiva {
  scoreRisco: number; labelRisco: string; corRisco: string;
  tendencias: TendenciaVital[]; fatores: FatorRisco[];
  previsoes: PrevisaoDeterioracao[]; recomendacoes: Recomendacao[];
  alertaPreditivo: string; confianca: number;
}

@Component({
  selector: 'app-patient-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, RiskBadgeComponent, News2RingComponent],
  template: `
    <div class="p-6 space-y-5 max-w-[1200px]">

      <!-- Back + breadcrumb -->
      <div class="flex items-center gap-2 text-sm text-canvas-400">
        <a routerLink="/dashboard" class="hover:text-primary-600 transition-colors flex items-center gap-1.5 font-medium">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
          Dashboard
        </a>
        <span class="text-canvas-300">/</span>
        <span class="text-canvas-600 font-medium">{{ paciente()?.nome ?? 'Paciente' }}</span>
      </div>

      <!-- Loading state -->
      <div *ngIf="loading()" class="flex items-center justify-center py-24 text-canvas-400 font-mono text-sm gap-3">
        <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        Carregando dados do paciente…
      </div>

      <ng-container *ngIf="!loading()">

        <!-- ── Patient header ─────────────────────────────────────── -->
        <div class="card p-5">
          <div class="flex items-start gap-6">

            <!-- Avatar initial -->
            <div class="w-14 h-14 rounded-xl bg-primary-600/10 border border-primary-200 flex items-center justify-center flex-shrink-0">
              <span class="font-display font-bold text-primary-600 text-xl">
                {{ paciente()?.nome?.charAt(0) ?? '?' }}
              </span>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h2 class="font-display font-bold text-canvas-900 text-xl leading-none">
                    {{ paciente()?.nome ?? '—' }}
                  </h2>
                  <div class="flex items-center gap-3 mt-1.5 flex-wrap">
                    <span class="text-sm text-canvas-500 font-mono">Leito {{ paciente()?.numeroLeito }}</span>
                    <span class="text-canvas-300">·</span>
                    <span class="text-sm text-canvas-500 font-mono">{{ paciente()?.alaHospitalar }}</span>
                    <span class="text-canvas-300">·</span>
                    <span class="text-sm text-canvas-500">{{ paciente()?.diagnosticoPrincipal }}</span>
                  </div>
                </div>
                <div class="flex items-center gap-3">
                  <app-news2-ring [score]="liveState()?.news2Score ?? 0" />
                  <app-risk-badge *ngIf="liveState()" [risco]="liveState()!.nivelRisco" />
                </div>
              </div>

              <div class="flex items-center gap-4 mt-3 text-xs font-mono text-canvas-400 flex-wrap">
                <span *ngIf="pulseiraVinculada()">Pulseira: <span class="text-primary-600 font-semibold">{{ pulseiraVinculada()!.codigo }}</span></span>
                <span *ngIf="!pulseiraVinculada()">Device: {{ paciente()?.deviceId ?? '—' }}</span>
                <span *ngIf="paciente()?.cpf">CPF: {{ paciente()!.cpf }}</span>
                <span *ngIf="liveState()">
                  Atualizado: {{ liveState()!.updatedAt | date:'HH:mm:ss' }}
                </span>
              </div>
            </div>

            <!-- Actions -->
            <div class="flex items-center gap-2 flex-shrink-0">
              <a [routerLink]="['/triagem', id]" class="btn-secondary text-xs py-2 gap-1.5">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12h6"/><path d="M12 9v6"/><path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0"/></svg>
                Nova Triagem
              </a>
              <button *ngIf="pulseiraVinculada()" (click)="desvincularPulseira()"
                      [disabled]="desvinculando()"
                      class="btn-secondary text-xs py-2 gap-1.5 border-status-orange/40 text-status-orange hover:bg-status-orange/5 disabled:opacity-50">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                {{ desvinculando() ? 'Desvinculando…' : 'Desvincular Pulseira' }}
              </button>
            </div>
          </div>
        </div>

        <!-- ── Live vitals (always visible) ──────────────────────── -->
        <div *ngIf="liveState()" class="card overflow-hidden">
          <div class="px-5 py-3 border-b border-canvas-100 flex items-center gap-2">
            <span class="live-dot bg-status-green text-status-green w-2 h-2"></span>
            <span class="section-heading">Sinais vitais ao vivo</span>
            <span class="text-[10px] font-mono text-canvas-400 ml-auto">
              {{ updatedAgo }}
            </span>
          </div>

          <div class="grid grid-cols-6 divide-x divide-canvas-100">
            <div class="flex flex-col items-center p-4 gap-0.5">
              <svg class="w-5 h-5 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11v6"/><path d="M9 14h6"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>
              <span [class]="frClass" class="font-mono font-bold text-2xl leading-none">{{ liveState()!.freqRespiratoria }}</span>
              <span class="text-[10px] font-mono text-canvas-400">resp/min</span>
              <span class="vital-label">FR</span>
            </div>
            <div class="flex flex-col items-center p-4 gap-0.5">
              <svg class="w-5 h-5 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2C12 2 4 9 4 14a8 8 0 0 0 16 0c0-5-8-12-8-12z"/><path d="M12 18v-4"/><path d="M10 16h4"/></svg>
              <span [class]="spo2Class" class="font-mono font-bold text-2xl leading-none">{{ liveState()!.spo2 }}%</span>
              <span class="text-[10px] font-mono text-canvas-400">saturação</span>
              <span class="vital-label">SpO2</span>
            </div>
            <div class="flex flex-col items-center p-4 gap-0.5">
              <svg class="w-5 h-5 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19.5 12.572l-7.5 7.428l-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"/></svg>
              <span [class]="fcClass" class="font-mono font-bold text-2xl leading-none">{{ liveState()!.freqCardiaca }}</span>
              <span class="text-[10px] font-mono text-canvas-400">bpm</span>
              <span class="vital-label">FC</span>
            </div>
            <div class="flex flex-col items-center p-4 gap-0.5">
              <svg class="w-5 h-5 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>
              <span [class]="tempClass" class="font-mono font-bold text-2xl leading-none">{{ liveState()!.temperatura }}°</span>
              <span class="text-[10px] font-mono text-canvas-400">Celsius</span>
              <span class="vital-label">Temp</span>
            </div>
            <div class="flex flex-col items-center p-4 gap-0.5">
              <svg class="w-5 h-5 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              <span [class]="pasClass" class="font-mono font-bold text-xl leading-none">{{ liveState()!.pas }}/{{ liveState()!.pad }}</span>
              <span class="text-[10px] font-mono text-canvas-400">mmHg</span>
              <span class="vital-label">PA</span>
            </div>
            <div class="flex flex-col items-center p-4 gap-0.5">
              <svg class="w-5 h-5 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
              <span [class]="acvpuClass" class="font-mono font-bold text-2xl leading-none">{{ liveState()!.nivelConsciencia }}</span>
              <span class="text-[10px] font-mono text-canvas-400 text-center leading-tight">{{ conscienciaLabel }}</span>
              <span class="vital-label">ACVPU</span>
            </div>
          </div>
        </div>

        <!-- ── Tabs ───────────────────────────────────────────────── -->
        <div>
          <div class="flex items-center gap-0.5 border-b border-canvas-200 mb-4">
            <button *ngFor="let tab of tabs"
                    (click)="activeTab.set(tab.key)"
                    [class]="activeTab() === tab.key
                ? 'border-b-2 border-primary-600 text-primary-600 font-semibold'
                : 'text-canvas-500 hover:text-canvas-700 border-b-2 border-transparent'"
                    class="px-4 py-2.5 text-sm font-body transition-all duration-150 -mb-px">
              {{ tab.label }}
            </button>
          </div>

          <!-- Tab: historico -->
          <div *ngIf="activeTab() === 'historico'" class="animate-fade-in">
            <div class="card overflow-hidden">
              <div class="px-5 py-3 border-b border-canvas-100 flex items-center justify-between">
                <span class="section-heading">Histórico de sinais vitais</span>
                <div class="flex gap-1.5">
                  <button *ngFor="let h of [6, 12, 24]" (click)="loadHistorico(h)"
                          [class]="horasFiltro() === h ? 'bg-primary-600 text-white' : 'bg-white text-canvas-500 border border-canvas-200 hover:border-canvas-300'"
                          class="text-xs font-mono px-2.5 py-1 rounded-md transition-all">
                    {{ h }}h
                  </button>
                </div>
              </div>
              <div class="overflow-x-auto">
                <table class="data-table">
                  <thead>
                  <tr>
                    <th>Horário</th>
                    <th>FR</th>
                    <th>SpO2</th>
                    <th>FC</th>
                    <th>Temp</th>
                    <th>PAS</th>
                    <th>PAD</th>
                    <th>ACVPU</th>
                    <th>NEWS2</th>
                    <th>Risco</th>
                  </tr>
                  </thead>
                  <tbody>
                  <tr *ngFor="let sv of historico()">
                    <td class="font-mono text-canvas-500 text-xs">{{ sv.timestamp | date:'dd/MM HH:mm' }}</td>
                    <td class="font-mono">{{ sv.freqRespiratoria }}</td>
                    <td class="font-mono" [class.text-status-red]="sv.spo2 < 92" [class.text-status-yellow]="sv.spo2 < 95 && sv.spo2 >= 92">{{ sv.spo2 }}%</td>
                    <td class="font-mono" [class.text-status-red]="sv.freqCardiaca > 130 || sv.freqCardiaca < 40">{{ sv.freqCardiaca }}</td>
                    <td class="font-mono" [class.text-status-red]="sv.temperatura > 39 || sv.temperatura < 35">{{ sv.temperatura }}°</td>
                    <td class="font-mono" [class.text-status-red]="sv.pas > 219 || sv.pas < 90">{{ sv.pas }}</td>
                    <td class="font-mono">{{ sv.pad }}</td>
                    <td class="font-mono">{{ sv.nivelConsciencia }}</td>
                    <td>
                        <span class="font-mono font-bold"
                              [class]="sv.news2Score >= 7 ? 'text-status-red' : sv.news2Score >= 5 ? 'text-status-orange' : sv.news2Score >= 3 ? 'text-status-yellow' : 'text-status-green'">
                          {{ sv.news2Score }}
                        </span>
                    </td>
                    <td>
                      <app-risk-badge [risco]="sv.nivelRisco" />
                    </td>
                  </tr>
                  <tr *ngIf="historico().length === 0">
                    <td colspan="10" class="text-center py-8 text-canvas-400 font-mono text-xs">Sem registros</td>
                  </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Tab: triagem -->
          <div *ngIf="activeTab() === 'triagem'" class="animate-fade-in">
            <div *ngIf="triagem(); else semTriagem" class="card p-5 space-y-4">
              <div class="flex items-start justify-between">
                <div>
                  <h3 class="font-display font-semibold text-canvas-900">Triagem Manchester</h3>
                  <p class="text-xs text-canvas-400 font-mono mt-0.5">
                    {{ triagem()!.dataHora | date:'dd/MM/yyyy HH:mm' }} · {{ triagem()!.enfermeiroResponsavel }}
                  </p>
                </div>
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold border"
                      [style.color]="manchesterColor"
                      [style.borderColor]="manchesterColor + '40'"
                      [style.background]="manchesterColor + '12'">
                  {{ manchesterLabel }}
                </span>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-xs text-canvas-400 font-mono uppercase tracking-wider mb-1">Queixa Principal</p>
                  <p class="text-canvas-800">{{ triagem()!.queixaPrincipal }}</p>
                </div>
                <div>
                  <p class="text-xs text-canvas-400 font-mono uppercase tracking-wider mb-1">Escala de Dor</p>
                  <div class="flex items-center gap-2">
                    <div class="flex gap-1">
                      <div *ngFor="let n of [1,2,3,4,5,6,7,8,9,10]"
                           [class]="n <= triagem()!.escalaDor ? painColor : 'bg-canvas-100'"
                           class="w-5 h-5 rounded-sm transition-colors">
                      </div>
                    </div>
                    <span class="font-mono font-semibold text-canvas-700">{{ triagem()!.escalaDor }}/10</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-5 gap-3 border rounded-xl border-canvas-100 overflow-hidden">
                <div class="flex flex-col items-center p-3 border-r border-canvas-100">
                  <span class="vital-label mb-1">PA inicial</span>
                  <span class="font-mono font-semibold text-canvas-800">{{ triagem()!.paInicial }}</span>
                </div>
                <div class="flex flex-col items-center p-3 border-r border-canvas-100">
                  <span class="vital-label mb-1">FC inicial</span>
                  <span class="font-mono font-semibold text-canvas-800">{{ triagem()!.fcInicial }}</span>
                </div>
                <div class="flex flex-col items-center p-3 border-r border-canvas-100">
                  <span class="vital-label mb-1">FR inicial</span>
                  <span class="font-mono font-semibold text-canvas-800">{{ triagem()!.frInicial }}</span>
                </div>
                <div class="flex flex-col items-center p-3 border-r border-canvas-100">
                  <span class="vital-label mb-1">Temp inicial</span>
                  <span class="font-mono font-semibold text-canvas-800">{{ triagem()!.tempInicial }}°</span>
                </div>
                <div class="flex flex-col items-center p-3">
                  <span class="vital-label mb-1">SpO2 inicial</span>
                  <span class="font-mono font-semibold text-canvas-800">{{ triagem()!.spo2Inicial }}%</span>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div *ngIf="triagem()!.comorbidades">
                  <p class="text-xs text-canvas-400 font-mono uppercase tracking-wider mb-1">Comorbidades</p>
                  <p class="text-canvas-700 text-sm">{{ triagem()!.comorbidades }}</p>
                </div>
                <div *ngIf="triagem()!.medicamentosUso">
                  <p class="text-xs text-canvas-400 font-mono uppercase tracking-wider mb-1">Medicamentos em Uso</p>
                  <p class="text-canvas-700 text-sm">{{ triagem()!.medicamentosUso }}</p>
                </div>
              </div>
            </div>

            <ng-template #semTriagem>
              <div class="flex flex-col items-center justify-center py-16 gap-3 text-canvas-400">
                <svg class="w-8 h-8 opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 12h6"/><path d="M12 9v6"/><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
                <p class="font-mono text-sm">Nenhuma triagem registrada</p>
                <a [routerLink]="['/triagem', id]" class="btn-primary text-xs py-2 mt-1">Registrar triagem</a>
              </div>
            </ng-template>
          </div>

          <!-- Tab: alertas -->
          <div *ngIf="activeTab() === 'alertas'" class="animate-fade-in">
            <div class="card overflow-hidden">
              <div class="overflow-x-auto">
                <table class="data-table">
                  <thead>
                  <tr>
                    <th>Horário</th>
                    <th>Tipo</th>
                    <th>Mensagem</th>
                    <th>Severidade</th>
                    <th>Reconhecido</th>
                  </tr>
                  </thead>
                  <tbody>
                  <tr *ngFor="let a of alertasPaciente()">
                    <td class="font-mono text-xs text-canvas-500">{{ a.timestamp | date:'dd/MM HH:mm:ss' }}</td>
                    <td class="font-mono text-xs">{{ a.tipoAlerta }}</td>
                    <td class="text-canvas-700">{{ a.mensagem }}</td>
                    <td>
                        <span [class]="a.severidade === 'EMERGENCIA' ? 'badge-pink' : a.severidade === 'URGENTE' ? 'badge-red' : 'badge-yellow'" class="badge">
                          {{ a.severidade }}
                        </span>
                    </td>
                    <td>
                        <span *ngIf="a.reconhecido" class="text-xs text-status-green font-mono flex items-center gap-1">
                          <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                          {{ a.reconhecidoPor }}
                        </span>
                      <span *ngIf="!a.reconhecido" class="text-xs text-canvas-400 font-mono">Pendente</span>
                    </td>
                  </tr>
                  <tr *ngIf="alertasPaciente().length === 0">
                    <td colspan="5" class="text-center py-8 text-canvas-400 font-mono text-xs">Sem alertas</td>
                  </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- ═══════════════════════════════════════════════════════
               Tab: preditiva  (dados 100% mockados no frontend)
               ═══════════════════════════════════════════════════════ -->
          <div *ngIf="activeTab() === 'preditiva'" class="animate-fade-in space-y-4">

            <!-- Banner de alerta preditivo -->
            <div class="card p-4 border-l-4" [style.borderLeftColor]="analise.corRisco">
              <p class="text-sm text-canvas-800 font-medium">{{ analise.alertaPreditivo }}</p>
              <p class="text-[10px] font-mono text-canvas-400 mt-1">
                Confiança do modelo: {{ analise.confianca }}% · Atualizado em tempo real
              </p>
            </div>

            <div class="grid grid-cols-3 gap-4">

              <!-- Gauge de risco -->
              <div class="card p-5 flex flex-col items-center justify-center">
                <span class="section-heading mb-3">Score de Risco Preditivo</span>
                <div class="relative" style="width:160px;height:100px">
                  <svg viewBox="0 0 160 100" class="w-full h-full">
                    <path d="M 10 80 A 70 70 0 0 1 150 80" fill="none" stroke="#e5e7eb" stroke-width="10" stroke-linecap="round"/>
                    <path [attr.d]="gaugeArc(analise.scoreRisco)" fill="none" [attr.stroke]="analise.corRisco" stroke-width="10" stroke-linecap="round" style="transition: all 1s ease"/>
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-end pb-1">
                    <span class="font-display font-bold text-3xl" [style.color]="analise.corRisco">{{ analise.scoreRisco | number:'1.0-0' }}%</span>
                  </div>
                </div>
                <span class="text-sm font-semibold mt-2" [style.color]="analise.corRisco">{{ analise.labelRisco }}</span>
              </div>

              <!-- Previsão de deterioração -->
              <div class="card p-5 col-span-2">
                <span class="section-heading mb-4 block">Previsão de Deterioração</span>
                <div class="space-y-4">
                  <ng-container *ngFor="let p of analise.previsoes">
                    <div class="flex items-center gap-3">
                      <span class="text-xs font-mono text-canvas-500 w-10 flex-shrink-0">{{ p.horas }}h</span>
                      <div class="flex-1 bg-canvas-100 rounded-full h-5 overflow-hidden relative">
                        <div class="h-full rounded-full transition-all duration-1000 ease-out flex items-center justify-end pr-2"
                             [style.width.%]="p.probabilidade"
                             [style.background]="p.probabilidade >= 70 ? 'linear-gradient(90deg,#f97316,#ef4444)' : p.probabilidade >= 40 ? 'linear-gradient(90deg,#f59e0b,#f97316)' : 'linear-gradient(90deg,#10b981,#f59e0b)'">
                          <span class="text-[10px] font-mono font-bold text-white drop-shadow-sm">{{ p.probabilidade }}%</span>
                        </div>
                      </div>
                    </div>
                  </ng-container>
                </div>
                <p class="text-[10px] text-canvas-400 font-mono mt-3">
                  Probabilidade estimada de piora clínica significativa (NEWS2 ≥ 5)
                </p>
              </div>
            </div>

            <!-- Tendências dos sinais vitais -->
            <div class="card p-5">
              <span class="section-heading mb-4 block">Tendência dos Sinais Vitais (últimas 6h)</span>
              <div class="grid grid-cols-5 gap-3">
                <ng-container *ngFor="let t of analise.tendencias">
                  <div class="rounded-xl border p-3 flex flex-col items-center gap-1 transition-all"
                       [class.border-status-red]="t.alerta"
                       [class.bg-status-red]="t.alerta"
                       [class.border-canvas-200]="!t.alerta">
                    <span class="text-[10px] font-mono text-canvas-400 uppercase tracking-wider">{{ t.label }}</span>
                    <div class="flex items-center gap-1.5">
                      <span class="font-mono font-bold text-xl"
                            [class.text-status-red]="t.alerta"
                            [class.text-canvas-800]="!t.alerta">{{ t.valor }}</span>
                      <span class="text-[10px] text-canvas-400">{{ t.unidade }}</span>
                    </div>
                    <div class="flex items-center gap-1 text-xs font-semibold"
                         [class.text-status-red]="t.tendencia === 'subindo' && t.alerta"
                         [class.text-status-green]="(t.tendencia === 'descendo' && !t.alerta) || t.tendencia === 'estavel'"
                         [class.text-status-orange]="(t.tendencia === 'descendo' && t.alerta) || (t.tendencia === 'subindo' && !t.alerta)">
                      <ng-container *ngIf="t.tendencia === 'subindo'">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>
                        <span>Subindo</span>
                      </ng-container>
                      <ng-container *ngIf="t.tendencia === 'descendo'">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>
                        <span>Descendo</span>
                      </ng-container>
                      <ng-container *ngIf="t.tendencia === 'estavel'">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"/></svg>
                        <span>Estável</span>
                      </ng-container>
                    </div>
                  </div>
                </ng-container>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">

              <!-- Fatores de risco -->
              <div class="card p-5">
                <span class="section-heading mb-3 block">Fatores de Risco Identificados</span>
                <div class="flex flex-wrap gap-2">
                  <ng-container *ngFor="let f of analise.fatores">
                    <span class="badge"
                          [class.badge-red]="f.peso === 'alto'"
                          [class.badge-yellow]="f.peso === 'medio'"
                          [class.badge-green]="f.peso === 'baixo'">
                      {{ f.nome }}
                    </span>
                  </ng-container>
                </div>
              </div>

              <!-- Recomendações -->
              <div class="card p-5">
                <span class="section-heading mb-3 block">Recomendações de Intervenção</span>
                <div class="space-y-2.5">
                  <ng-container *ngFor="let r of analise.recomendacoes">
                    <div class="flex items-start gap-3 p-3 rounded-lg border transition-all"
                         [class.border-status-red]="r.urgencia === 'alta'"
                         [class.bg-status-red]="r.urgencia === 'alta'"
                         [class.border-canvas-200]="r.urgencia !== 'alta'">
                      <span class="text-xl flex-shrink-0">{{ r.icone }}</span>
                      <div class="min-w-0">
                        <div class="flex items-center gap-2">
                          <p class="text-sm font-semibold text-canvas-800">{{ r.titulo }}</p>
                          <span *ngIf="r.urgencia === 'alta'" class="badge badge-red text-[9px]">URGENTE</span>
                        </div>
                        <p class="text-xs text-canvas-500 mt-0.5">{{ r.descricao }}</p>
                      </div>
                    </div>
                  </ng-container>
                </div>
              </div>

            </div>

            <!-- Disclaimer -->
            <div class="text-center py-3">
              <p class="text-[10px] text-canvas-400 font-mono">
                ⚕️ Análise gerada por modelo preditivo baseado em IA · Não substitui avaliação médica · Dados para apoio à decisão clínica
              </p>
            </div>

          </div>
          <!-- fim tab preditiva -->

          <!-- Tab: vitais -->
          <div *ngIf="activeTab() === 'vitais'" class="animate-fade-in">
            <div *ngIf="!liveState()" class="flex flex-col items-center justify-center py-16 text-canvas-400 gap-3">
              <p class="font-mono text-sm">Aguardando dados ao vivo…</p>
              <p class="text-xs">Nenhuma leitura recebida via WebSocket para este paciente.</p>
            </div>
          </div>

        </div>
        <!-- fim tabs -->

      </ng-container>
    </div>
  `,
})
export class PatientDetailComponent implements OnInit {
  @Input() id!: string;

  private pacienteService = inject(PacienteService);
  private sinalVitalService = inject(SinalVitalService);
  private alertaService = inject(AlertaService);
  private triagemService = inject(TriagemService);
  private monitor = inject(MonitorService);
  private pulseiraService = inject(PulseiraService);

  readonly loading = signal(true);
  readonly paciente = signal<Paciente | null>(null);
  readonly historico = signal<SinalVital[]>([]);
  readonly alertasPaciente = signal<Alerta[]>([]);
  readonly triagem = signal<Triagem | null>(null);
  readonly horasFiltro = signal(24);
  readonly activeTab = signal<Tab>('historico');
  readonly pulseiraVinculada = signal<Pulseira | null>(null);
  readonly desvinculando = signal(false);

  readonly liveState = () => this.monitor.patients().get(Number(this.id)) ?? null;

  tabs = [
    {key: 'historico' as Tab, label: 'Histórico'},
    {key: 'triagem' as Tab, label: 'Triagem'},
    {key: 'alertas' as Tab, label: 'Alertas'},
    {key: 'preditiva' as Tab, label: 'Análise Preditiva'},
  ];

  ngOnInit(): void {
    const pid = Number(this.id);
    this.pacienteService.buscar(pid).subscribe({
      next: p => {
        this.paciente.set(p);
        this.loading.set(false);
        this.loadPulseiraVinculada();
      },
      error: () => this.loading.set(false),
    });
    this.loadHistorico(24);
    this.alertaService.porPaciente(pid).subscribe(a => this.alertasPaciente.set(a));
    this.triagemService.buscarPorPaciente(pid).subscribe({
      next: t => this.triagem.set(t),
      error: () => {
      },
    });
  }

  loadPulseiraVinculada(): void {
    const pid = Number(this.id);
    this.pulseiraService.listarTodas().subscribe({
      next: pulseiras => {
        const vinculada = pulseiras.find(p =>
            p.status === 'EM_USO' &&
            p.pacienteVinculado?.id === pid
        );
        this.pulseiraVinculada.set(vinculada ?? null);
      },
      error: () => {
      },
    });
  }

  desvincularPulseira(): void {
    const p = this.pulseiraVinculada();
    if (!p) return;
    this.desvinculando.set(true);
    this.pulseiraService.desvincular(p.id).subscribe({
      next: () => {
        this.pulseiraVinculada.set(null);
        this.desvinculando.set(false);
        this.pacienteService.buscar(Number(this.id)).subscribe(pac => this.paciente.set(pac));
      },
      error: () => this.desvinculando.set(false),
    });
  }

  loadHistorico(horas: number): void {
    this.horasFiltro.set(horas);
    this.sinalVitalService.historico(Number(this.id), horas).subscribe(h => this.historico.set(h));
  }

  get updatedAgo(): string {
    const s = this.liveState();
    if (!s) return '—';
    const secs = Math.round((Date.now() - s.updatedAt.getTime()) / 1000);
    return secs < 60 ? `${secs}s` : `${Math.round(secs / 60)}min`;
  }

  // ── Classes de cor dos vitais ────────────────────────────────────────────
  get frClass(): string {
    const v = this.liveState()!.freqRespiratoria;
    return v > 24 || v < 12 ? 'text-status-red' : v > 20 ? 'text-status-yellow' : 'text-canvas-800';
  }

  get spo2Class(): string {
    const v = this.liveState()!.spo2;
    return v < 92 ? 'text-status-red' : v < 95 ? 'text-status-yellow' : 'text-canvas-800';
  }

  get fcClass(): string {
    const v = this.liveState()!.freqCardiaca;
    return v > 130 || v < 40 ? 'text-status-red' : v > 110 || v < 50 ? 'text-status-yellow' : 'text-canvas-800';
  }

  get tempClass(): string {
    const v = this.liveState()!.temperatura;
    return v > 39 || v < 35 ? 'text-status-red' : v > 38 || v < 36 ? 'text-status-yellow' : 'text-canvas-800';
  }

  get pasClass(): string {
    const v = this.liveState()!.pas;
    return v > 219 || v < 90 ? 'text-status-red' : v < 110 ? 'text-status-yellow' : 'text-canvas-800';
  }

  get acvpuClass(): string {
    const v = this.liveState()!.nivelConsciencia;
    return v === 'A' ? 'text-canvas-800' : v === 'C' ? 'text-status-yellow' : 'text-status-red';
  }

  get conscienciaLabel(): string {
    return CONSCIENCIA_LABELS[this.liveState()?.nivelConsciencia ?? 'A'];
  }

  get manchesterColor(): string {
    return MANCHESTER_CONFIG[this.triagem()!.classificacaoManchester]?.color ?? '#888';
  }

  get manchesterLabel(): string {
    return MANCHESTER_CONFIG[this.triagem()!.classificacaoManchester]?.label ?? '';
  }

  get painColor(): string {
    const d = this.triagem()!.escalaDor;
    return d >= 8 ? 'bg-status-red' : d >= 5 ? 'bg-status-orange' : d >= 3 ? 'bg-status-yellow' : 'bg-status-green';
  }

  // ── Análise preditiva (100% mockada no frontend) ─────────────────────────
  get analise(): AnalisePreditiva {
    const diag = this.paciente()?.diagnosticoPrincipal ?? '';
    const tri = this.triagem();
    const manchester = tri?.classificacaoManchester ?? 'AMARELO';
    const dor = tri?.escalaDor ?? 3;

    // Score base por Manchester + dor
    const base = manchester === 'VERMELHO' ? 88 : manchester === 'LARANJA' ? 72 : manchester === 'AMARELO' ? 55 : 30;
    const score = Math.min(98, base + dor * 1.5);
    const corRisco = score >= 75 ? '#ef4444' : score >= 50 ? '#f97316' : score >= 30 ? '#f59e0b' : '#10b981';
    const labelRisco = score >= 75 ? 'Risco Crítico' : score >= 50 ? 'Risco Alto' : score >= 30 ? 'Risco Moderado' : 'Risco Baixo';

    const tendencias: TendenciaVital[] = [
      {
        label: 'Freq. Cardíaca',
        valor: tri ? `${tri.fcInicial}` : '85',
        unidade: 'bpm',
        tendencia: diag.includes('cardíaca') ? 'subindo' : 'estavel',
        alerta: diag.includes('cardíaca')
      },
      {
        label: 'SpO2',
        valor: tri ? `${tri.spo2Inicial}` : '95',
        unidade: '%',
        tendencia: diag.includes('DPOC') || diag.includes('Pneumonia') ? 'descendo' : 'estavel',
        alerta: diag.includes('DPOC') || diag.includes('Pneumonia')
      },
      {
        label: 'Temperatura',
        valor: tri ? `${tri.tempInicial}` : '37.2',
        unidade: '°C',
        tendencia: diag.includes('Sepse') ? 'subindo' : 'estavel',
        alerta: diag.includes('Sepse')
      },
      {
        label: 'Freq. Resp.',
        valor: tri ? `${tri.frInicial}` : '18',
        unidade: 'rpm',
        tendencia: score > 60 ? 'subindo' : 'estavel',
        alerta: score > 70
      },
      {
        label: 'PA Sistólica',
        valor: tri?.paInicial?.split('/')[0] ?? '130',
        unidade: 'mmHg',
        tendencia: diag.includes('AVC') ? 'subindo' : 'estavel',
        alerta: diag.includes('AVC')
      },
    ];

    const fatores: FatorRisco[] = [
      ...(tri?.comorbidades ? tri.comorbidades.split(',').map(c => ({nome: c.trim(), peso: 'medio' as const})) : []),
      {
        nome: `Manchester: ${manchester}`,
        peso: manchester === 'VERMELHO' || manchester === 'LARANJA' ? 'alto' as const : 'medio' as const
      },
      ...(dor >= 6 ? [{nome: `Dor intensa (${dor}/10)`, peso: 'alto' as const}] : []),
      {nome: diag, peso: 'alto' as const},
    ];

    const mult = score / 60;
    const previsoes: PrevisaoDeterioracao[] = [
      {horas: 4, probabilidade: Math.min(95, Math.round(score * 0.60 * mult))},
      {horas: 8, probabilidade: Math.min(95, Math.round(score * 0.80 * mult))},
      {horas: 12, probabilidade: Math.min(98, Math.round(score * 0.95 * mult))},
    ];

    const recMap: Record<string, Recomendacao[]> = {
      'Insuficiência cardíaca': [
        {
          icone: '💊',
          titulo: 'Ajuste de diuréticos',
          descricao: 'Considerar aumento de furosemida conforme balanço hídrico',
          urgencia: 'alta'
        },
        {
          icone: '📊',
          titulo: 'Monitorização contínua',
          descricao: 'ECG contínuo e controle de peso diário',
          urgencia: 'media'
        },
      ],
      'DPOC': [
        {
          icone: '🫁',
          titulo: 'Oxigenoterapia controlada',
          descricao: 'Manter SpO2 entre 88-92%, evitar hiperóxia',
          urgencia: 'alta'
        },
        {
          icone: '💉',
          titulo: 'Broncodilatadores',
          descricao: 'Nebulização com salbutamol + ipratrópio 6/6h',
          urgencia: 'media'
        },
      ],
      'Sepse': [
        {
          icone: '🩸',
          titulo: 'Protocolo de Sepse',
          descricao: 'Hemoculturas + antibiótico empírico em 1h',
          urgencia: 'alta'
        },
        {icone: '💧', titulo: 'Ressuscitação volêmica', descricao: 'SF 0,9% 30mL/kg nas primeiras 3h', urgencia: 'alta'},
      ],
      'Pneumonia': [
        {
          icone: '💊',
          titulo: 'Antibioticoterapia',
          descricao: 'Iniciar esquema empírico conforme protocolo institucional',
          urgencia: 'alta'
        },
        {
          icone: '🫁',
          titulo: 'Suporte ventilatório',
          descricao: 'Avaliar necessidade de VNI se SpO2 < 92%',
          urgencia: 'media'
        },
      ],
      'AVC': [
        {
          icone: '🧠',
          titulo: 'Protocolo AVC',
          descricao: 'Avaliar janela trombolítica, TC de crânio urgente',
          urgencia: 'alta'
        },
        {
          icone: '📏',
          titulo: 'Controle pressórico',
          descricao: 'Manter PAS < 180mmHg, monitorar NIHSS',
          urgencia: 'alta'
        },
      ],
    };
    const diagKey = Object.keys(recMap).find(k => diag.includes(k)) ?? '';
    const recomendacoes = recMap[diagKey] ?? [
      {
        icone: '📋',
        titulo: 'Avaliação médica',
        descricao: 'Solicitar reavaliação conforme evolução clínica',
        urgencia: 'media'
      },
    ];

    const alertaMap: Record<string, string> = {
      'Insuficiência cardíaca': '⚠️ Risco de descompensação cardíaca nas próximas 8h — tendência de aumento da FC e queda da SpO2',
      'DPOC': '⚠️ Risco de insuficiência respiratória — SpO2 em tendência de queda progressiva',
      'Sepse': '🚨 Risco elevado de choque séptico — padrão compatível com SIRS em evolução',
      'Pneumonia': '⚠️ Risco de SDRA — monitorar relação PaO2/FiO2 e padrão respiratório',
      'AVC': '🚨 Risco de extensão do AVC — instabilidade hemodinâmica detectada',
    };
    const alertaKey = Object.keys(alertaMap).find(k => diag.includes(k)) ?? '';
    const alertaPreditivo = alertaMap[alertaKey] ?? '📊 Monitoramento preditivo ativo — sem alertas críticos no momento';

    // confiança fixa por diagnóstico para evitar rerenders aleatórios
    const confiancaMap: Record<string, number> = {
      'Insuficiência cardíaca': 91, 'DPOC': 87, 'Sepse': 94, 'Pneumonia': 89, 'AVC': 93,
    };
    const confianca = confiancaMap[diagKey] ?? 85;

    return {
      scoreRisco: score,
      labelRisco,
      corRisco,
      tendencias,
      fatores,
      previsoes,
      recomendacoes,
      alertaPreditivo,
      confianca
    };
  }

  gaugeArc(score: number): string {
    const r = 70, cx = 80, cy = 80;
    const angle = (score / 100) * 180;
    const rad = (angle * Math.PI) / 180;
    const x = cx - r * Math.cos(rad);
    const y = cy - r * Math.sin(rad);
    const large = angle > 180 ? 1 : 0;
    return `M ${cx - r} ${cy} A ${r} ${r} 0 ${large} 1 ${x} ${y}`;
  }
}
