import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Alerta } from '../models/domain.models';

@Injectable({ providedIn: 'root' })
export class AlertaService extends ApiService {

  ativos(): Observable<Alerta[]> {
    return this.get<Alerta[]>('/api/alertas/ativos');
  }

  porPaciente(pacienteId: number): Observable<Alerta[]> {
    return this.get<Alerta[]>(`/api/alertas/${pacienteId}`);
  }

  reconhecer(id: number, usuario: string): Observable<Alerta> {
    return this.patch<Alerta>(`/api/alertas/${id}/reconhecer`, { usuario });
  }
}
