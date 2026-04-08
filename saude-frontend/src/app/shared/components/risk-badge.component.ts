import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NivelRisco, RISCO_CONFIG } from '../../core/models/domain.models';

@Component({
  selector: 'app-risk-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span [class]="badgeClass">
      <svg *ngIf="risco === 'QUEDA_EMERGENCIA'" class="w-3 h-3 mr-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      {{ label }}
    </span>
  `,
})
export class RiskBadgeComponent {
  @Input({ required: true }) risco!: NivelRisco;

  get label(): string { return RISCO_CONFIG[this.risco]?.label ?? this.risco; }
  get badgeClass(): string { return RISCO_CONFIG[this.risco]?.badgeClass ?? 'badge'; }
}
