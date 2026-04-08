import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PatientMonitorState, RISCO_CONFIG, CONSCIENCIA_LABELS } from '../../core/models/domain.models';
import { RiskBadgeComponent } from '../../shared/components/risk-badge.component';
import { News2RingComponent } from '../../shared/components/news2-ring.component';

@Component({
  selector: 'app-patient-card',
  standalone: true,
  imports: [CommonModule, RouterLink, RiskBadgeComponent, News2RingComponent],
  template: `
    <div [class]="cardClass"
      class="card p-0 overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 group animate-fade-in">

      <!-- Queda banner -->
      <div *ngIf="p.quedaDetectada"
        class="bg-status-pink text-white text-[11px] font-mono font-bold px-4 py-1.5 flex items-center gap-2 animate-pulse">
        <svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        QUEDA DETECTADA — ACIONAR EQUIPE
      </div>

      <!-- Card header -->
      <div class="flex items-start justify-between p-4 pb-3">
        <div class="flex-1 min-w-0 pr-3">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-primary-600/10 border border-primary-200 flex items-center justify-center flex-shrink-0">
              <span class="font-display font-bold text-primary-600 text-sm">{{ p.nomePaciente.charAt(0) }}</span>
            </div>
            <div class="min-w-0">
              <div class="font-display font-semibold text-canvas-900 text-[15px] leading-tight truncate">
                {{ p.nomePaciente }}
              </div>
              <div class="flex items-center gap-2 mt-0.5">
                <span class="text-xs font-mono text-canvas-400">{{ p.leito }}</span>
                <span class="text-canvas-200">·</span>
                <span class="text-xs font-mono text-canvas-400 truncate">{{ p.deviceId }}</span>
              </div>
            </div>
          </div>
        </div>
        <app-news2-ring *ngIf="hasVitals" [score]="p.news2Score" />
      </div>

      <!-- Waiting state for patients without vital signs -->
      <div *ngIf="!hasVitals" class="border-t border-canvas-100 px-4 py-6 text-center">
        <div class="flex flex-col items-center gap-2 text-canvas-400">
          <svg class="w-6 h-6 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          <p class="text-xs font-mono">Aguardando sinais vitais</p>
        </div>
      </div>

      <!-- Vitals grid -->
      <div *ngIf="hasVitals" class="grid grid-cols-4 border-t border-canvas-100">
        <!-- FR -->
        <div class="flex flex-col items-center p-3 border-r border-canvas-100">
          <svg class="w-4 h-4 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11v6"/><path d="M9 14h6"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>
          <span [class]="frClass" class="vital-value">{{ p.freqRespiratoria }}</span>
          <span class="vital-unit">resp/min</span>
          <span class="vital-label">FR</span>
        </div>

        <!-- SpO2 -->
        <div class="flex flex-col items-center p-3 border-r border-canvas-100">
          <svg class="w-4 h-4 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2C12 2 4 9 4 14a8 8 0 0 0 16 0c0-5-8-12-8-12z"/><path d="M12 18v-4"/><path d="M10 16h4"/></svg>
          <span [class]="spo2Class" class="vital-value">{{ roundVal(p.spo2, 0) }}%</span>
          <span class="vital-unit">saturação</span>
          <span class="vital-label">SpO2</span>
        </div>

        <!-- FC -->
        <div class="flex flex-col items-center p-3 border-r border-canvas-100">
          <svg class="w-4 h-4 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19.5 12.572l-7.5 7.428l-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"/></svg>
          <span [class]="fcClass" class="vital-value">{{ p.freqCardiaca }}</span>
          <span class="vital-unit">bpm</span>
          <span class="vital-label">FC</span>
        </div>

        <!-- Temp -->
        <div class="flex flex-col items-center p-3">
          <svg class="w-4 h-4 text-canvas-400 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>
          <span [class]="tempClass" class="vital-value">{{ roundVal(p.temperatura, 1) }}°</span>
          <span class="vital-unit">Celsius</span>
          <span class="vital-label">TEMP</span>
        </div>
      </div>

      <!-- PA + Consciência -->
      <div *ngIf="hasVitals" class="grid grid-cols-2 border-t border-canvas-100">
        <div class="flex flex-col items-center p-3 border-r border-canvas-100">
          <span [class]="pasClass" class="font-mono font-semibold text-base leading-none">
            {{ p.pas }}/{{ p.pad }}
          </span>
          <span class="vital-unit mt-0.5">mmHg</span>
          <span class="vital-label">PA</span>
        </div>
        <div class="flex flex-col items-center p-3">
          <span class="font-mono font-semibold text-lg leading-none" [class]="acvpuClass">
            {{ p.nivelConsciencia }}
          </span>
          <span class="vital-unit mt-0.5">ACVPU</span>
          <span class="vital-label">{{ conscienciaLabel }}</span>
        </div>
      </div>

      <!-- Footer -->
      <div class="flex items-center justify-between px-4 py-2.5 border-t border-canvas-100 bg-canvas-50/50">
        <app-risk-badge [risco]="p.nivelRisco" />
        <div class="flex items-center gap-2">
          <span *ngIf="hasVitals" class="text-[10px] text-canvas-400 font-mono">{{ updatedAgo }}</span>
          <a [routerLink]="['/pacientes', p.pacienteId]"
            class="text-[11px] text-primary-600 font-semibold hover:text-primary-700 transition-colors"
            (click)="$event.stopPropagation()">
            Detalhes →
          </a>
        </div>
      </div>
    </div>
  `,
})
export class PatientCardComponent {
  @Input({ required: true }) p!: PatientMonitorState;

  get hasVitals(): boolean {
    return this.p.freqCardiaca > 0 || this.p.spo2 > 0 || this.p.freqRespiratoria > 0;
  }

  roundVal(val: number, decimals: number): string {
    return val.toFixed(decimals);
  }

  get cardClass(): string {
    const r = this.p.nivelRisco;
    if (r === 'QUEDA_EMERGENCIA')  return 'border-status-pink!  shadow-[0_0_20px_rgba(236,72,153,0.2)]';
    if (r === 'CRITICO_VERMELHO')  return 'border-status-red!   shadow-[0_0_16px_rgba(239,68,68,0.15)]';
    if (r === 'ALTO_LARANJA')      return 'border-status-orange! shadow-[0_0_12px_rgba(249,115,22,0.12)]';
    if (r === 'MEDIO_AMARELO')     return 'border-status-yellow!';
    return '';
  }

  get frClass():   string { return this.p.freqRespiratoria > 24 || this.p.freqRespiratoria < 12 ? 'text-status-red' : this.p.freqRespiratoria > 20 ? 'text-status-yellow' : 'text-canvas-800'; }
  get spo2Class(): string { return this.p.spo2 < 92 ? 'text-status-red' : this.p.spo2 < 95 ? 'text-status-yellow' : 'text-canvas-800'; }
  get fcClass():   string { return this.p.freqCardiaca > 130 || this.p.freqCardiaca < 40 ? 'text-status-red' : this.p.freqCardiaca > 110 || this.p.freqCardiaca < 50 ? 'text-status-yellow' : 'text-canvas-800'; }
  get tempClass(): string { return this.p.temperatura > 39 || this.p.temperatura < 35 ? 'text-status-red' : this.p.temperatura > 38 || this.p.temperatura < 36 ? 'text-status-yellow' : 'text-canvas-800'; }
  get pasClass():  string { return this.p.pas > 219 || this.p.pas < 90 ? 'text-status-red' : this.p.pas < 110 ? 'text-status-yellow' : 'text-canvas-800'; }
  get acvpuClass():string { return this.p.nivelConsciencia === 'A' ? 'text-canvas-800' : this.p.nivelConsciencia === 'C' ? 'text-status-yellow' : 'text-status-red'; }

  get conscienciaLabel(): string {
    return CONSCIENCIA_LABELS[this.p.nivelConsciencia] ?? this.p.nivelConsciencia;
  }

  get updatedAgo(): string {
    const secs = Math.round((Date.now() - this.p.updatedAt.getTime()) / 1000);
    if (secs < 60)  return `${secs}s`;
    return `${Math.round(secs / 60)}min`;
  }
}
