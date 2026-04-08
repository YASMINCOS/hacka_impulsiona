import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Pulseira, CadastroPulseiraRequest, VincularPulseiraRequest } from '../models/domain.models';

@Injectable({ providedIn: 'root' })
export class PulseiraService extends ApiService {

  listarTodas(): Observable<Pulseira[]> {
    return this.get<Pulseira[]>('/api/pulseiras');
  }

  listarDisponiveis(): Observable<Pulseira[]> {
    return this.get<Pulseira[]>('/api/pulseiras/disponiveis');
  }

  buscarPorCodigo(codigo: string): Observable<Pulseira> {
    return this.get<Pulseira>(`/api/pulseiras/${codigo}`);
  }

  cadastrar(req: CadastroPulseiraRequest): Observable<Pulseira> {
    return this.post<Pulseira>('/api/pulseiras', req);
  }

  vincular(req: VincularPulseiraRequest): Observable<Pulseira> {
    return this.post<Pulseira>('/api/pulseiras/vincular', req);
  }

  desvincular(id: number): Observable<Pulseira> {
    return this.patch<Pulseira>(`/api/pulseiras/${id}/desvincular`, {});
  }
}
