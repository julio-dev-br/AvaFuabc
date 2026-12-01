import { Component, Inject, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { PesquisaReacaoService, PayloadPesquisaReacao } from '../../services/pesquisa-reacao.service';
import { AlertsService } from '../../services/alerts.service';

export interface PesquisaReacaoDialogData {
  treinamentoId: number;
  treinamentoTitulo: string;
}

interface StepCriterio {
  numero: number;
  campo: keyof Omit<PayloadPesquisaReacao, 'treinamentoId' | 'sugestoes_melhorias'>;
  titulo: string;
  pergunta: string;
  icone: string;
}

@Component({
  selector: 'app-pesquisa-reacao-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  template: `
    <div style="background: var(--bg-card); color: var(--text-primary); border-radius: 12px; overflow: hidden; max-width: 100%;">
      <!-- Cabeçalho -->
      <div style="padding: 18px 22px; background: var(--bg-subtle); border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
        <div>
          <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-brand); margin-bottom: 4px;">
            <mat-icon style="font-size: 16px; width: 16px; height: 16px;">rate_review</mat-icon>
            Avaliação de Reação • Etapa {{ stepAtual }} de 8
          </div>
          <h2 style="margin: 0; font-size: 17px; font-weight: 700; color: var(--text-primary); line-height: 1.3;">
            {{ data.treinamentoTitulo }}
          </h2>
        </div>

        <button mat-icon-button type="button" (click)="fechar()" [disabled]="isEnviando" style="color: var(--text-muted); margin-top: -4px; margin-right: -8px;">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <!-- Barra de Progresso -->
      <mat-progress-bar mode="determinate" [value]="(stepAtual / 8) * 100" style="height: 5px;"></mat-progress-bar>

      <!-- Corpo da Etapa -->
      <div style="padding: 24px 22px; min-height: 250px; display: flex; flex-direction: column; justify-content: space-between; gap: 20px;">
        @if (stepAtual <= 7) {
          <div style="display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px;">
            <div style="width: 48px; height: 48px; border-radius: 12px; background: var(--bg-subtle); border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: center; color: var(--text-brand);">
              <mat-icon style="font-size: 26px; width: 26px; height: 26px;">{{ criterioAtual.icone }}</mat-icon>
            </div>

            <div>
              <span style="font-size: 12px; font-weight: 700; color: var(--text-brand); text-transform: uppercase; letter-spacing: 0.4px;">
                Critério {{ criterioAtual.numero }} de 7 • {{ criterioAtual.titulo }}
              </span>
              <h3 style="margin: 6px 0 0 0; font-size: 16px; font-weight: 600; color: var(--text-primary); line-height: 1.45; max-width: 460px;">
                {{ criterioAtual.pergunta }}
              </h3>
            </div>
            <!-- Seletor de Estrelas (0 a 5) -->
            <div style="margin-top: 10px; display: flex; flex-direction: column; align-items: center; gap: 10px;">
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: center;">
                <button type="button"
                  (click)="definirNota(criterioAtual.campo, 0)"
                  [style.background-color]="notas[criterioAtual.campo] === 0 ? 'rgba(239, 68, 68, 0.15)' : 'var(--bg-subtle)'"
                  [style.border]="notas[criterioAtual.campo] === 0 ? '1.5px solid #ef4444' : '1px solid var(--border-color)'"
                  [style.color]="notas[criterioAtual.campo] === 0 ? '#ef4444' : 'var(--text-muted)'"
                  style="height: 38px; padding: 0 12px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; transition: all 0.15s;">
                  0 ★
                </button>

               @for (estrela of estrelas; track estrela) {

                <button type="button"
                  (mouseenter)="hoverEstrela = estrela"
                  (mouseleave)="hoverEstrela = null"
                  (click)="definirNota(criterioAtual.campo, estrela)"
                  style="background: transparent; border: none; padding: 4px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.15s;"
                  [style.transform]="(hoverEstrela || notas[criterioAtual.campo] || 0) >= estrela ? 'scale(1.12)' : 'scale(1)'">
                  <mat-icon
                    [style.color]="(hoverEstrela !== null ? hoverEstrela : (notas[criterioAtual.campo] ?? -1)) >= estrela ? '#f59e0b' : 'var(--border-color)'"
                    style="font-size: 36px; width: 36px; height: 36px;">
                    {{ (hoverEstrela !== null ? hoverEstrela : (notas[criterioAtual.campo] ?? -1)) >= estrela ? 'star' : 'star_border' }}
                  </mat-icon>
                </button>
                }
              </div>

              <div style="font-size: 13px; font-weight: 600; min-height: 20px;"
                [style.color]="notas[criterioAtual.campo] !== null ? 'var(--text-brand)' : 'var(--text-muted)'">
                {{ obterLegendaNota(hoverEstrela !== null ? hoverEstrela : notas[criterioAtual.campo]) }}
              </div>
            </div>
          </div>
        } @else {
          <!-- Step 8: Sugestões de Melhorias -->
          <div style="display: flex; flex-direction: column; gap: 12px;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <div style="width: 40px; height: 40px; border-radius: 10px; background: var(--bg-subtle); border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: center; color: var(--text-brand); flex-shrink: 0;">
                <mat-icon>forum</mat-icon>
              </div>
              <div>
                <span style="font-size: 11px; font-weight: 700; color: var(--text-brand); text-transform: uppercase;">
                  Etapa Final (8 de 8) • Espaço Aberto
                </span>
                <h3 style="margin: 2px 0 0 0; font-size: 15.5px; font-weight: 700; color: var(--text-primary);">
                  Deixe suas sugestões ou opiniões de melhoria
                </h3>
              </div>
            </div>

            <textarea
              [(ngModel)]="sugestoesMelhorias"
              rows="4"
              placeholder="Opcional: conte o que mais gostou ou o que podemos aprimorar nos próximos treinamentos da Fundação ABC..."
              style="width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-subtle); color: var(--text-primary); font-family: inherit; font-size: 13.5px; line-height: 1.5; resize: vertical; outline: none;">
            </textarea>

            <div style="padding: 10px 14px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; font-size: 12.5px;">
              <span style="color: var(--text-muted); font-weight: 600;">Sua média geral atribuída:</span>
              <span style="font-weight: 800; color: #f59e0b; display: inline-flex; align-items: center; gap: 4px; font-size: 14px;">
                <mat-icon style="font-size: 18px; width: 18px; height: 18px;">star</mat-icon>
                {{ calcularMediaAtual() }} / 5.0
              </span>
            </div>
          </div>
        }

        <!-- Rodapé de Navegação -->
        <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 14px; border-top: 1px solid var(--border-color);">
          <button mat-stroked-button type="button" (click)="voltarStep()" [disabled]="stepAtual === 1 || isEnviando"
            style="border-color: var(--border-color); color: var(--text-secondary);">
            <mat-icon style="font-size: 18px; width: 18px; height: 18px;">arrow_back</mat-icon>
            Anterior
          </button>

          @if (stepAtual <= 7) {
          <button mat-flat-button type="button" (click)="avancarStep()"
            [disabled]="notas[criterioAtual.campo] === null"
            style="background-color: var(--brand-primary) !important; color: #ffffff; font-weight: 700;">
            Próximo
            <mat-icon style="font-size: 18px; width: 18px; height: 18px; margin-left: 4px;">arrow_forward</mat-icon>
          </button>
          } @else {
          <button mat-flat-button type="button" (click)="enviarAvaliacao()" [disabled]="isEnviando"
            style="background-color: #10b981 !important; color: #ffffff; font-weight: 700; padding: 0 20px;">
            <mat-icon style="font-size: 18px; width: 18px; height: 18px; margin-right: 6px;">check_circle</mat-icon>
            {{ isEnviando ? 'Enviando...' : 'Concluir Avaliação' }}
          </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class PesquisaReacaoDialogComponent {
  private dialogRef = inject(MatDialogRef<PesquisaReacaoDialogComponent>);
  private pesquisaService = inject(PesquisaReacaoService);
  private alerts = inject(AlertsService);

  stepAtual = 1;
  hoverEstrela: number | null = null;
  readonly estrelas: number[] = Array.from({ length: 5 }, (_, i) => i + 1);
  sugestoesMelhorias = '';
  isEnviando = false;

  criterios: StepCriterio[] = [
    {
      numero: 1,
      campo: 'nota_material_didatico',
      titulo: 'Material Didático',
      pergunta: 'Como você avalia a excelência e a qualidade do material didático disponibilizado?',
      icone: 'menu_book',
    },
    {
      numero: 2,
      campo: 'nota_carga_horaria',
      titulo: 'Carga Horária',
      pergunta: 'O tempo e a carga horária do treinamento foram adequados para abordar o conteúdo?',
      icone: 'schedule',
    },
    {
      numero: 3,
      campo: 'nota_tema_motivador',
      titulo: 'Engajamento',
      pergunta: 'O tema e a forma de apresentação foram motivadores e engajadores?',
      icone: 'local_fire_department',
    },
    {
      numero: 4,
      campo: 'nota_novos_conhecimentos',
      titulo: 'Aprendizado',
      pergunta: 'O treinamento proporcionou a aquisição de novos conhecimentos relevantes?',
      icone: 'psychology',
    },
    {
      numero: 5,
      campo: 'nota_riqueza_informacoes',
      titulo: 'Profundidade',
      pergunta: 'Como você avalia a riqueza, clareza e profundidade das informações apresentadas?',
      icone: 'auto_awesome',
    },
    {
      numero: 6,
      campo: 'nota_aplicabilidade_pratica',
      titulo: 'Prática no Dia a Dia',
      pergunta: 'Os exemplos práticos e a aplicabilidade do conteúdo ajudam na sua rotina de trabalho?',
      icone: 'build_circle',
    },
    {
      numero: 7,
      campo: 'nota_crescimento_profissional',
      titulo: 'Desenvolvimento',
      pergunta: 'Qual a importância deste treinamento para o seu crescimento profissional na Fundação ABC?',
      icone: 'trending_up',
    },
  ];

  notas: Record<StepCriterio['campo'], number | null> = {
    nota_material_didatico: null,
    nota_carga_horaria: null,
    nota_tema_motivador: null,
    nota_novos_conhecimentos: null,
    nota_riqueza_informacoes: null,
    nota_aplicabilidade_pratica: null,
    nota_crescimento_profissional: null,
  };

  constructor(@Inject(MAT_DIALOG_DATA) public data: PesquisaReacaoDialogData) {}

  get criterioAtual(): StepCriterio {
    return this.criterios[this.stepAtual - 1];
  }

  definirNota(campo: StepCriterio['campo'], valor: number): void {
    this.notas[campo] = valor;
  }

  obterLegendaNota(nota: number | null): string {
    if (nota === null || nota === undefined) return 'Selecione uma nota de 0 a 5 estrelas';
    const legendas: Record<number, string> = {
      0: '0 ★ — Muito Insatisfeito',
      1: '1 ★ — Insatisfeito',
      2: '2 ★ — Abaixo do Esperado',
      3: '3 ★ — Satisfatório',
      4: '4 ★ — Muito Bom',
      5: '5 ★ — Excelente!',
    };
    return legendas[nota] || '';
  }

  calcularMediaAtual(): string {
    const valores = Object.values(this.notas).map((v) => Number(v ?? 0));
    const soma = valores.reduce((acc, v) => acc + v, 0);
    return (soma / 7).toFixed(1);
  }

  avancarStep(): void {
    if (this.stepAtual < 8) {
      this.hoverEstrela = null;
      this.stepAtual++;
    }
  }

  voltarStep(): void {
    if (this.stepAtual > 1) {
      this.hoverEstrela = null;
      this.stepAtual--;
    }
  }

  fechar(): void {
    this.dialogRef.close(false);
  }

  enviarAvaliacao(): void {
    this.isEnviando = true;
    const payload: PayloadPesquisaReacao = {
      treinamentoId: Number(this.data.treinamentoId),
      nota_material_didatico: Number(this.notas.nota_material_didatico ?? 5),
      nota_carga_horaria: Number(this.notas.nota_carga_horaria ?? 5),
      nota_tema_motivador: Number(this.notas.nota_tema_motivador ?? 5),
      nota_novos_conhecimentos: Number(this.notas.nota_novos_conhecimentos ?? 5),
      nota_riqueza_informacoes: Number(this.notas.nota_riqueza_informacoes ?? 5),
      nota_aplicabilidade_pratica: Number(this.notas.nota_aplicabilidade_pratica ?? 5),
      nota_crescimento_profissional: Number(this.notas.nota_crescimento_profissional ?? 5),
      sugestoes_melhorias: this.sugestoesMelhorias,
    };

    this.pesquisaService.responderPesquisa(payload).subscribe({
      next: (res) => {
        this.isEnviando = false;
        this.alerts.sucesso(res?.message || 'Avaliação de reação registrada com sucesso! ⭐');
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.isEnviando = false;
        const msg = err.error?.message || 'Não foi possível salvar sua avaliação.';
        this.alerts.erro(msg);
      },
    });
  }
}
