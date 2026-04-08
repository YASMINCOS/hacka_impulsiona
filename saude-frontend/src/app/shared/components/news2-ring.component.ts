import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-news2-ring',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-col items-center gap-0.5">
      <div [class]="ringClass" class="news2-ring">
        {{ score }}
      </div>
      <span class="text-[10px] font-mono font-semibold text-canvas-400 tracking-widest uppercase">NEWS2</span>
    </div>
  `,
})
export class News2RingComponent {
  @Input({ required: true }) score!: number;

  get ringClass(): string {
    if (this.score === 0)   return 'text-status-green  border-status-green/30  bg-status-green/5';
    if (this.score <= 2)    return 'text-status-green  border-status-green/30  bg-status-green/5';
    if (this.score <= 4)    return 'text-status-yellow border-status-yellow/30 bg-status-yellow/5';
    if (this.score <= 6)    return 'text-status-orange border-status-orange/30 bg-status-orange/5';
    return 'text-status-red border-status-red/40 bg-status-red/8 animate-pulse-slow';
  }
}
