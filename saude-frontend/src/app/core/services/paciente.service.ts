import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Paciente } from '../models/domain.models';

@Injectable({ providedIn: 'root' })
export class PacienteService extends ApiService {

  listar(): Observable<Paciente[]> {
    return this.get<Paciente[]>('/api/pacientes');
  }

  buscar(id: number): Observable<Paciente> {
    return this.get<Paciente>(`/api/pacientes/${id}`);
  }

  criar(paciente: Partial<Paciente>): Observable<Paciente> {
    return this.post<Paciente>('/api/pacientes', paciente);
  }

  atualizar(id: number, dados: Partial<Paciente>): Observable<Paciente> {
    return this.put<Paciente>(`/api/pacientes/${id}`, dados);
  }

  vincularPulseira(id: number, deviceId: string): Observable<Paciente> {
    return this.patch<Paciente>(`/api/pacientes/${id}/vincular-pulseira`, { deviceId });
  }
}
