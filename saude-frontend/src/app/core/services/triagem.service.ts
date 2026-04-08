import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Triagem, TriagemRequest } from '../models/domain.models';

@Injectable({ providedIn: 'root' })
export class TriagemService extends ApiService {

  registrar(req: TriagemRequest): Observable<Triagem> {
    return this.post<Triagem>('/api/triagem', req);
  }

  buscarPorPaciente(pacienteId: number): Observable<Triagem> {
    return this.get<Triagem>(`/api/triagem/${pacienteId}`);
  }
}
