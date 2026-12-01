import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PayloadPesquisaReacao {
  treinamentoId: number;
  nota_material_didatico: number;
  nota_carga_horaria: number;
  nota_tema_motivador: number;
  nota_novos_conhecimentos: number;
  nota_riqueza_informacoes: number;
  nota_aplicabilidade_pratica: number;
  nota_crescimento_profissional: number;
  sugestoes_melhorias?: string;
}

@Injectable({
  providedIn: 'root',
})
export class PesquisaReacaoService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/pesquisa-reacao`;

  private obterHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  responderPesquisa(payload: PayloadPesquisaReacao): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/responder`, payload, {
      headers: this.obterHeaders(),
    });
  }

  obterMinhaPesquisa(treinamentoId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/minha/${treinamentoId}`, {
      headers: this.obterHeaders(),
    });
  }

  obterRelatorioAdmin(treinamentoId?: number): Observable<any> {
    const url = treinamentoId
      ? `${this.apiUrl}/admin/relatorio?treinamentoId=${treinamentoId}`
      : `${this.apiUrl}/admin/relatorio`;
    return this.http.get<any>(url, {
      headers: this.obterHeaders(),
    });
  }
}
