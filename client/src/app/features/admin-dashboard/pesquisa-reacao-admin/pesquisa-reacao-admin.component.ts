import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { PesquisaReacaoService } from '../../../core/services/pesquisa-reacao.service';
import { TreinamentoService } from '../../../core/services/treinamento.service';

@Component({
    selector: 'app-pesquisa-reacao-admin',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatIconModule,
        MatButtonModule,
        MatCardModule,
        MatProgressBarModule,
    ],
    template: `
    <div style="display: flex; flex-direction: column; gap: 20px; width: 100%; box-sizing: border-box;">
      <!-- Cabeçalho + Filtro por Curso -->
      <div
        style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; background: var(--bg-card); padding: 18px 20px; border-radius: 10px; border: 1px solid var(--border-color); box-shadow: var(--card-shadow);">
        <div>
          <h3 style="margin: 0; font-size: 17px; font-weight: 700; color: var(--text-brand); display: flex; align-items: center; gap: 8px;">
            <mat-icon>star_rate</mat-icon>
            Avaliação de Reação & Satisfação dos Colaboradores
          </h3>
          <p style="margin: 4px 0 0 0; font-size: 13px; color: var(--text-muted);">
            Consolidação analítica das notas (0 a 5 estrelas) e sugestões enviadas ao final dos treinamentos.
          </p>
        </div>

        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          <select
            [(ngModel)]="treinamentoSelecionadoId"
            (change)="carregarRelatorio()"
            style="height: 38px; padding: 0 12px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--bg-subtle); color: var(--text-primary); font-size: 13px; font-weight: 600; min-width: 240px; cursor: pointer;">
            <option [ngValue]="null">Todos os Treinamentos</option>
            @for (curso of cursosDisponiveis; track curso.id) {
            <option [ngValue]="curso.id">{{ curso.titulo }}</option>
            }
          </select>

          <button mat-stroked-button type="button" (click)="carregarRelatorio()"
            style="height: 38px; border-color: var(--border-color); color: var(--text-secondary);">
            <mat-icon style="font-size: 18px; width: 18px; height: 18px;">refresh</mat-icon>
            Atualizar
          </button>
        </div>
      </div>

      @if (isLoading) {
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }

      <!-- KPIs Principais -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
        <div
          style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 10px; padding: 18px 20px; box-shadow: var(--card-shadow); display: flex; flex-direction: column; gap: 6px;">
          <span style="font-size: 12px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">
            Total de Avaliações
          </span>
          <div style="font-size: 28px; font-weight: 800; color: var(--text-primary);">
            {{ relatorio?.totalRespostas || 0 }}
          </div>
          <span style="font-size: 12px; color: var(--text-muted);">Pesquisas concluídas em 8 steps</span>
        </div>

        <div
          style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 10px; padding: 18px 20px; box-shadow: var(--card-shadow); display: flex; flex-direction: column; gap: 6px;">
          <span style="font-size: 12px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">
            Nota Média Geral
          </span>
          <div style="font-size: 28px; font-weight: 800; color: #f59e0b; display: flex; align-items: center; gap: 6px;">
            {{ (relatorio?.mediaGeral || 0).toFixed(2) }}
            <mat-icon style="font-size: 26px; width: 26px; height: 26px;">star</mat-icon>
          </div>
          <span style="font-size: 12px; color: var(--text-muted);">Escala oficial de 0.00 a 5.00</span>
        </div>

        <div
          style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 10px; padding: 18px 20px; box-shadow: var(--card-shadow); display: flex; flex-direction: column; gap: 6px;">
          <span style="font-size: 12px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">
            Índice de Satisfação
          </span>
          <div style="font-size: 28px; font-weight: 800; color: #10b981;">
            {{ calcularIndiceSatisfacao() }}%
          </div>
          <span style="font-size: 12px; color: var(--text-muted);">Aprovação média dos critérios</span>
        </div>
      </div>

      <!-- Médias por Critério (Steps 1 a 7) -->
      <div
        style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 10px; padding: 20px; box-shadow: var(--card-shadow);">
        <h4 style="margin: 0 0 16px 0; font-size: 15px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
          <mat-icon style="color: var(--text-brand); font-size: 20px; width: 20px; height: 20px;">bar_chart</mat-icon>
          Desempenho por Dimensão Avaliada (Steps 1 a 7)
        </h4>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 14px;">
          @for (item of dimensoesLista; track item.chave) {
          <div style="padding: 14px 16px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-color); display: flex; flex-direction: column; gap: 8px; min-width: 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
              <span style="font-size: 13px; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 6px; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                <mat-icon style="font-size: 17px; width: 17px; height: 17px; color: var(--text-brand); flex-shrink: 0;">{{ item.icone }}</mat-icon>
                <span style="overflow: hidden; text-overflow: ellipsis;">{{ item.titulo }}</span>
              </span>
              <span style="font-size: 13px; font-weight: 800; color: #f59e0b; white-space: nowrap; flex-shrink: 0;">
                {{ obterNotaDimensao(item.chave).toFixed(2) }} / 5.0
              </span>
            </div>
            <div style="width: 100%; height: 8px; border-radius: 999px; background: var(--border-color); overflow: hidden;">
              <div [style.width.%]="(obterNotaDimensao(item.chave) / 5) * 100"
                style="height: 100%; border-radius: 999px; background: linear-gradient(90deg, #f59e0b, #10b981); transition: width 0.3s;">
              </div>
            </div>
          </div>
          }
        </div>

      </div>
      <!-- Ranking por Treinamento + Mural de Sugestões (Step 8) -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 18px;">
        <!-- Ranking por Curso -->
        <div
          style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 10px; padding: 20px; box-shadow: var(--card-shadow); display: flex; flex-direction: column; gap: 12px;">
          <h4 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
            <mat-icon style="color: #f59e0b; font-size: 20px; width: 20px; height: 20px;">emoji_events</mat-icon>
            Satisfação por Treinamento
          </h4>

          @if (!relatorio?.porTreinamento?.length) {
          <p style="margin: 12px 0; font-size: 13px; color: var(--text-muted);">
            Nenhuma avaliação registrada até o momento.
          </p>
          } @else {
          <div style="display: flex; flex-direction: column; gap: 10px; max-height: 360px; overflow-y: auto; padding-right: 4px;">
            @for (curso of relatorio.porTreinamento; track curso.treinamentoId) {
            <div style="padding: 12px 14px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; gap: 12px;">
              <div style="min-width: 0;">
                <div style="font-size: 13.5px; font-weight: 700; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  {{ curso.titulo }}
                </div>
                <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 2px;">
                  {{ curso.totalAvaliacoes }} avaliação(ões) recebida(s)
                </div>
              </div>

              <span style="padding: 4px 10px; border-radius: 999px; background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.35); color: #f59e0b; font-weight: 800; font-size: 12.5px; display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0;">
                {{ curso.mediaGeral.toFixed(2) }} ★
              </span>
            </div>
            }
          </div>
          }
        </div>

        <!-- Mural de Sugestões & Comentários (Step 8) -->
        <div
          style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 10px; padding: 20px; box-shadow: var(--card-shadow); display: flex; flex-direction: column; gap: 12px;">
          <h4 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
            <mat-icon style="color: var(--text-brand); font-size: 20px; width: 20px; height: 20px;">forum</mat-icon>
            Sugestões & Feedbacks dos Colaboradores (Step 8)
          </h4>

          @if (!relatorio?.feedbacks?.length) {
          <p style="margin: 12px 0; font-size: 13px; color: var(--text-muted);">
            Nenhum comentário enviado para este filtro.
          </p>
          } @else {
          <div style="display: flex; flex-direction: column; gap: 12px; max-height: 360px; overflow-y: auto; padding-right: 4px;">
            @for (fb of relatorio.feedbacks; track fb.id) {
            <div style="padding: 14px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-color); display: flex; flex-direction: column; gap: 6px;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
                <div>
                  <div style="font-size: 13px; font-weight: 700; color: var(--text-primary);">
                    {{ fb.colaboradorNome }}
                  </div>
                  <div style="font-size: 11px; color: var(--text-muted);">
                    {{ fb.colaboradorCargo }} • {{ fb.treinamentoTitulo }}
                  </div>
                </div>
                <span style="font-size: 12px; font-weight: 800; color: #f59e0b; flex-shrink: 0;">
                  {{ fb.mediaGeral.toFixed(1) }} ★
                </span>
              </div>

              <p style="margin: 4px 0 0 0; font-size: 12.5px; color: var(--text-secondary); line-height: 1.45; font-style: italic;">
                {{ fb.sugestoesMelhorias ? '"' + fb.sugestoesMelhorias + '"' : 'Sem comentário adicional registrado.' }}
              </p>
            </div>
            }
          </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class PesquisaReacaoAdminComponent implements OnInit {
    private pesquisaService = inject(PesquisaReacaoService);
    private treinamentoService = inject(TreinamentoService);

    isLoading = false;
    treinamentoSelecionadoId: number | null = null;
    cursosDisponiveis: any[] = [];
    relatorio: any = null;

    dimensoesLista = [
        { chave: 'materialDidatico', titulo: '1. Material Didático', icone: 'menu_book' },
        { chave: 'cargaHoraria', titulo: '2. Tempo & Carga Horária', icone: 'schedule' },
        { chave: 'temaMotivador', titulo: '3. Tema Motivador', icone: 'local_fire_department' },
        { chave: 'novosConhecimentos', titulo: '4. Novos Conhecimentos', icone: 'psychology' },
        { chave: 'riquezaInformacoes', titulo: '5. Riqueza das Informações', icone: 'auto_awesome' },
        { chave: 'aplicabilidadePratica', titulo: '6. Aplicabilidade Prática', icone: 'build_circle' },
        { chave: 'crescimentoProfissional', titulo: '7. Crescimento Profissional', icone: 'trending_up' },
    ];

    ngOnInit(): void {
        this.carregarCursos();
        this.carregarRelatorio();
    }

    carregarCursos(): void {
        this.treinamentoService.obterTreinamentosGerencial().subscribe({
            next: (cursos) => {
                this.cursosDisponiveis = cursos || [];
            },
            error: () => { },
        });
    }


    carregarRelatorio(): void {
        this.isLoading = true;
        this.pesquisaService.obterRelatorioAdmin(this.treinamentoSelecionadoId || undefined).subscribe({
            next: (dados) => {
                this.relatorio = dados;
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    obterNotaDimensao(chave: string): number {
        return Number(this.relatorio?.mediasPorCriterio?.[chave] || 0);
    }

    calcularIndiceSatisfacao(): number {
        const media = Number(this.relatorio?.mediaGeral || 0);
        return Math.round((media / 5) * 100);
    }
}
