import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Usuario, CadastroUsuarioRequest } from '../models/domain.models';

@Injectable({ providedIn: 'root' })
export class UsuarioService extends ApiService {

  listarTodos(): Observable<Usuario[]> {
    return this.get<Usuario[]>('/api/usuarios');
  }

  buscarPorId(id: number): Observable<Usuario> {
    return this.get<Usuario>(`/api/usuarios/${id}`);
  }

  cadastrar(req: CadastroUsuarioRequest): Observable<Usuario> {
    return this.post<Usuario>('/api/usuarios', req);
  }

  inativar(id: number): Observable<void> {
    return this.patch<void>(`/api/usuarios/${id}/inativar`, {});
  }
}
