import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  SinalVital,
  SinalVitalRequest,
  SinalVitalResponse,
} from '../models/domain.models';

@Injectable({ providedIn: 'root' })
export class SinalVitalService extends ApiService {

  enviarLeitura(req: SinalVitalRequest): Observable<SinalVitalResponse> {
    return this.post<SinalVitalResponse>('/api/sinais-vitais', req);
  }

  painel(): Observable<SinalVital[]> {
    return this.get<SinalVital[]>('/api/sinais-vitais/painel');
  }

  historico(pacienteId: number, horas = 24): Observable<SinalVital[]> {
    return this.get<SinalVital[]>(
      `/api/sinais-vitais/${pacienteId}/historico?horas=${horas}`
    );
  }
}
