import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class TrilhaService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/trilhas`;

  private obterHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  listarMinhasTrilhas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/minhas`, {
      headers: this.obterHeaders(),
    });
  }

  listarTodasAdmin(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin`, {
      headers: this.obterHeaders(),
    });
  }

  criarTrilha(payload: { titulo: string; descricao?: string; obrigatoria?: boolean }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/admin`, payload, {
      headers: this.obterHeaders(),
    });
  }

  atualizarTrilha(
    id: number,
    payload: { titulo?: string; descricao?: string; obrigatoria?: boolean; ativo?: boolean },
  ): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/admin/${id}`, payload, {
      headers: this.obterHeaders(),
    });
  }

  excluirTrilha(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/admin/${id}`, {
      headers: this.obterHeaders(),
    });
  }

  adicionarTreinamento(trilhaId: number, treinamentoId: number, ordem?: number): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/admin/${trilhaId}/treinamentos`,
      { treinamentoId, ordem },
      { headers: this.obterHeaders() },
    );
  }

  removerTreinamento(trilhaId: number, treinamentoId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/admin/${trilhaId}/treinamentos/${treinamentoId}`, {
      headers: this.obterHeaders(),
    });
  }

  vincularPublico(
    trilhaId: number,
    payload: {
      tipo: 'EMPRESA' | 'CARGO' | 'EMPRESA_CARGO' | 'USUARIO';
      empresaId?: string | number | null;
      cargoId?: string | number | null;
      usuarioId?: number | null;
      descricaoRef?: string;
    },
  ): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/admin/${trilhaId}/publicos`, payload, {
      headers: this.obterHeaders(),
    });
  }

  removerPublico(publicoId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/admin/publicos/${publicoId}`, {
      headers: this.obterHeaders(),
    });
  }
}
