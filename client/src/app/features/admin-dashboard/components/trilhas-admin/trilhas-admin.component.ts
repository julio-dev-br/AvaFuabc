import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';

import { TrilhaService } from '../../../../core/services/trilha.service';
import { TreinamentoService } from '../../../../core/services/treinamento.service';
import { AlertsService } from '../../../../core/services/alerts.service';
import { ConfirmDialogComponent } from '../../../../core/components/confirm-dialog.component';

@Component({
  selector: 'app-trilhas-admin',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatProgressBarModule,
  ],
  template: `
    <div style="display: flex; flex-direction: column; gap: 20px; width: 100%; box-sizing: border-box;">
    <!-- Cabeçalho -->
      <div
        style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; background: var(--bg-card); padding: 18px 20px; border-radius: 10px; border: 1px solid var(--border-color); box-shadow: var(--card-shadow);">
        <div>
          <h3 style="margin: 0; font-size: 17px; font-weight: 700; color: var(--text-brand); display: flex; align-items: center; gap: 8px;">
            <mat-icon>route</mat-icon>
            Gestão de Trilhas de Aprendizagem (Empresa &times; Função)
          </h3>
          <p style="margin: 4px 0 0 0; font-size: 13px; color: var(--text-muted);">
            Agrupe treinamentos em jornadas sequenciais por Empresa, Função (Protheus) ou Colaboradores Locais.
          </p>
        </div>

        <button mat-flat-button type="button" (click)="exibirFormNovaTrilha = !exibirFormNovaTrilha"
          style="background-color: var(--brand-primary) !important; color: #ffffff !important; height: 40px; font-weight: 600; border-radius: 6px; padding: 0 18px;">
          <mat-icon style="margin-right: 4px;">{{ exibirFormNovaTrilha ? 'close' : 'add' }}</mat-icon>
          {{ exibirFormNovaTrilha ? 'Fechar Formulário' : 'Nova Trilha' }}
        </button>
      </div>

      @if (isLoading) {
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }

      <!-- Formulário de Nova Trilha -->
      @if (exibirFormNovaTrilha) {
      <div
        style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 10px; padding: 20px; box-shadow: var(--card-shadow); display: flex; flex-direction: column; gap: 14px;">
        <h4 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--text-brand);">
          Cadastrar Nova Trilha Institucional
        </h4>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px;">
          <mat-form-field appearance="outline" class="compact-form" style="width: 100%; margin-bottom: 0;">
            <mat-label>Título da Trilha</mat-label>
            <input matInput [(ngModel)]="novaTrilha.titulo" placeholder="Ex: Integração Enfermagem - Hospital Mário Covas">
          </mat-form-field>

          <div style="display: flex; align-items: center; padding: 0 8px;">
            <mat-checkbox [(ngModel)]="novaTrilha.obrigatoria" color="primary" style="font-weight: 600; color: var(--text-primary);">
              Trilha Obrigatória (Matrícula automática em cascata)
            </mat-checkbox>
          </div>
        </div>

        <mat-form-field appearance="outline" class="compact-form" style="width: 100%; margin-bottom: 0;">
          <mat-label>Objetivo / Descrição da Trilha</mat-label>
          <textarea matInput rows="2" [(ngModel)]="novaTrilha.descricao"
            placeholder="Descreva o público e os objetivos desta jornada de capacitação..."></textarea>
        </mat-form-field>

        <div style="display: flex; justify-content: flex-end; gap: 10px;">
          <button mat-button type="button" (click)="exibirFormNovaTrilha = false" style="color: var(--text-muted);">
            Cancelar
          </button>
          <button mat-flat-button type="button" [disabled]="!novaTrilha.titulo.trim()" (click)="salvarNovaTrilha()"
            style="background-color: #10b981 !important; color: #ffffff !important; font-weight: 600; border-radius: 6px; padding: 0 20px;">
            Criar Trilha
          </button>
        </div>
      </div>
      }
      <!-- Lista de Trilhas Cadastradas -->
      @if (!isLoading && trilhas.length === 0) {
      <div
        style="background: var(--bg-card); border: 1px dashed var(--border-color); border-radius: 10px; padding: 40px 20px; text-align: center; color: var(--text-muted);">
        <mat-icon style="font-size: 40px; width: 40px; height: 40px; opacity: 0.6; margin-bottom: 8px;">route</mat-icon>
        <p style="margin: 0; font-size: 14px; font-weight: 600;">Nenhuma trilha de aprendizagem cadastrada ainda.</p>
        <p style="margin: 4px 0 0 0; font-size: 12.5px;">Clique em <strong>Nova Trilha</strong> acima para montar a primeira jornada.</p>
      </div>
      }
      @for (trilha of trilhas; track trilha.id) {
      <div
        style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 10px; padding: 20px; box-shadow: var(--card-shadow); display: flex; flex-direction: column; gap: 16px;">
       
        <!-- Topo da Trilha -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; border-bottom: 1px solid var(--border-color); padding-bottom: 14px;">
          <div style="flex: 1; min-width: 240px;">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <h4 style="margin: 0; font-size: 16px; font-weight: 700; color: var(--text-primary);">{{ trilha.titulo }}</h4>

              <span [style.background-color]="trilha.ativo ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.15)'"
                [style.color]="trilha.ativo ? '#10b981' : '#f59e0b'"
                [style.border]="trilha.ativo ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.4)'"
                style="padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700; text-transform: uppercase;">
                {{ trilha.ativo ? 'Publicada' : 'Rascunho' }}
              </span>

              <span [style.background-color]="trilha.obrigatoria ? 'rgba(239, 68, 68, 0.14)' : 'var(--bg-subtle)'"
                [style.color]="trilha.obrigatoria ? '#f87171' : 'var(--text-secondary)'"
                [style.border]="trilha.obrigatoria ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid var(--border-color)'"
                style="padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700; text-transform: uppercase;">
                {{ trilha.obrigatoria ? 'Obrigatória' : 'Eletiva' }}
              </span>
            </div>
            @if (trilha.descricao) {
            <p style="margin: 6px 0 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.4;">{{ trilha.descricao }}</p>
            }
          </div>

          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button type="button" (click)="alternarPublicacaoTrilha(trilha)"
              [style.background-color]="trilha.ativo ? 'var(--bg-subtle)' : '#10b981'"
              [style.color]="trilha.ativo ? 'var(--text-secondary)' : '#ffffff'"
              [style.border]="trilha.ativo ? '1px solid var(--border-color)' : 'none'"
              style="border-radius: 6px; padding: 6px 12px; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;">
              <mat-icon style="font-size: 16px; width: 16px; height: 16px;">{{ trilha.ativo ? 'visibility_off' : 'publish' }}</mat-icon>
              {{ trilha.ativo ? 'Mover p/ Rascunho' : 'Publicar Trilha' }}
            </button>

            <button type="button" (click)="confirmarExclusaoTrilha(trilha)" title="Excluir trilha"
              style="background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.35); color: #ef4444; border-radius: 6px; padding: 6px 10px; font-size: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;">
              <mat-icon style="font-size: 16px; width: 16px; height: 16px;">delete_outline</mat-icon>
              Excluir
            </button>
          </div>
        </div>

        <!-- Grade: Etapas (Cursos) à esquerda + Elegibilidade (Empresa x Função / Colaborador Local) à direita -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 18px;">
          <!-- Coluna 1: Cursos da Trilha -->
          <div style="background: var(--bg-subtle); border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; display: flex; flex-direction: column; gap: 10px;">
            <div style="font-size: 12.5px; font-weight: 700; color: var(--text-brand); text-transform: uppercase; letter-spacing: 0.3px;">
              1. Sequência de Treinamentos ({{ trilha.treinamentos?.length || 0 }})
            </div>

            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <select [(ngModel)]="cursoSelecionadoPorTrilha[trilha.id]"
                style="flex: 1; min-width: 180px; height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-primary); font-size: 12.5px;">
                <option [ngValue]="null">Selecione um treinamento...</option>
                @for (c of cursosDisponiveis; track c.id) {
                <option [ngValue]="c.id">{{ c.titulo }}</option>
                }
              </select>
              <button mat-flat-button type="button" (click)="adicionarCursoNaTrilha(trilha.id)"
                [disabled]="!cursoSelecionadoPorTrilha[trilha.id]"
                style="background-color: var(--brand-primary) !important; color: #ffffff !important; height: 36px; font-size: 12px; font-weight: 600; border-radius: 6px; padding: 0 12px;">
                + Adicionar
              </button>
            </div>

            <div style="display: flex; flex-direction: column; gap: 6px;">
              @for (item of trilha.treinamentos; track item.id) {
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 8px 10px;">
                <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                  <span style="width: 22px; height: 22px; border-radius: 50%; background: var(--bg-active-link); color: var(--text-brand); font-size: 11px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;">
                    {{ item.ordem }}
                  </span>
                  <span style="font-size: 12.5px; font-weight: 600; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    {{ item.treinamento?.titulo }}
                  </span>
                </div>
                <button type="button" (click)="removerCursoDaTrilha(trilha.id, item.treinamento_id)" title="Remover da trilha"
                  style="border: none; background: transparent; color: #ef4444; cursor: pointer; display: inline-flex; padding: 2px;">
                  <mat-icon style="font-size: 17px; width: 17px; height: 17px;">close</mat-icon>
                </button>
              </div>
              }
            </div>
          </div>

          <!-- Coluna 2: Público-Alvo -->
          <div style="background: var(--bg-subtle); border: 1px solid var(--border-color); border-radius: 8px; padding: 14px; display: flex; flex-direction: column; gap: 10px;">
            <div style="font-size: 12.5px; font-weight: 700; color: var(--text-brand); text-transform: uppercase; letter-spacing: 0.3px;">
              2. Público-Alvo (Empresa &times; Função / Local)
            </div>

            <div style="display: flex; flex-direction: column; gap: 8px;">
              <select [(ngModel)]="getFormPublico(trilha.id).tipo"
                style="height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-primary); font-size: 12.5px; font-weight: 600;">
                <option value="EMPRESA_CARGO">Empresa + Função (Protheus)</option>
                <option value="EMPRESA">Empresa Inteira (Protheus)</option>
                <option value="CARGO">Função / Cargo Específico (Protheus)</option>
                <option value="USUARIO">Colaborador Individual (Local / Fora do Protheus)</option>
              </select>

              @if (getFormPublico(trilha.id).tipo === 'EMPRESA' || getFormPublico(trilha.id).tipo === 'EMPRESA_CARGO') {
              <select [(ngModel)]="getFormPublico(trilha.id).empresaId"
                style="height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-primary); font-size: 12.5px;">
                <option [ngValue]="null">Selecione a Empresa / Mantida...</option>
                @for (emp of listaEmpresas; track emp.id) {
                <option [ngValue]="emp.id">{{ emp.nome }}</option>
                }
              </select>
              }

              @if (getFormPublico(trilha.id).tipo === 'CARGO' || getFormPublico(trilha.id).tipo === 'EMPRESA_CARGO') {
              <select [(ngModel)]="getFormPublico(trilha.id).cargoId"
                style="height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-primary); font-size: 12.5px;">
                <option [ngValue]="null">Selecione a Função / Cargo...</option>
                @for (cargo of listaCargos; track cargo.id) {
                <option [ngValue]="cargo.id">{{ cargo.nome }}</option>
                }
              </select>
              }

              @if (getFormPublico(trilha.id).tipo === 'USUARIO') {
              <select [(ngModel)]="getFormPublico(trilha.id).usuarioId"
                style="height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-primary); font-size: 12.5px;">
                <option [ngValue]="null">Selecione o Colaborador cadastrado no AVA...</option>
                @for (u of listaUsuarios; track u.id) {
                <option [ngValue]="u.id">{{ u.nome }} ({{ u.email || 'Local' }})</option>
                }
              </select>
              }

              <button mat-stroked-button type="button" (click)="vincularRegraPublico(trilha.id)"
                style="border-color: var(--text-brand); color: var(--text-brand); height: 36px; font-size: 12px; font-weight: 700; border-radius: 6px;">
                + Vincular Regra de Público
              </button>
            </div>

            <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px;">
              @if (!trilha.publicos?.length) {
              <span style="font-size: 12px; color: var(--text-muted);">
                Sem filtro restritivo (disponível para todos os colaboradores).
              </span>
              }
              @for (pub of trilha.publicos; track pub.id) {
              <span style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: var(--bg-card); border: 1px solid var(--border-color); font-size: 11.5px; font-weight: 600; color: var(--text-primary);">
                <span>{{ pub.descricao_ref || pub.tipo }}</span>
                <button type="button" (click)="removerRegraPublico(pub.id)"
                  style="border: none; background: transparent; color: #ef4444; cursor: pointer; display: inline-flex; padding: 0;">
                  <mat-icon style="font-size: 14px; width: 14px; height: 14px;">close</mat-icon>
                </button>
              </span>
              }
            </div>
          </div>
        </div>
      </div>
      }
    </div>
  `,
})
export class TrilhasAdminComponent implements OnInit {
  private trilhaService = inject(TrilhaService);
  private treinamentoService = inject(TreinamentoService);
  private alerts = inject(AlertsService);
  private dialog = inject(MatDialog);

  trilhas: any[] = [];
  cursosDisponiveis: any[] = [];
  listaEmpresas: any[] = [];
  listaCargos: any[] = [];
  listaUsuarios: any[] = [];

  isLoading = false;
  exibirFormNovaTrilha = false;
  novaTrilha = { titulo: '', descricao: '', obrigatoria: true };

  cursoSelecionadoPorTrilha: Record<number, number | null> = {};
  formPublicoPorTrilha: Record<
    number,
    { tipo: 'EMPRESA' | 'CARGO' | 'EMPRESA_CARGO' | 'USUARIO'; empresaId: string | null; cargoId: string | null; usuarioId: number | null }
  > = {};

  ngOnInit(): void {
    this.carregarDados();
  }

  getFormPublico(trilhaId: number) {
    if (!this.formPublicoPorTrilha[trilhaId]) {
      this.formPublicoPorTrilha[trilhaId] = {
        tipo: 'EMPRESA_CARGO',
        empresaId: null,
        cargoId: null,
        usuarioId: null,
      };
    }
    return this.formPublicoPorTrilha[trilhaId];
  }

  carregarDados(): void {
    this.isLoading = true;
    this.trilhaService.listarTodasAdmin().subscribe({
      next: (dados) => {
        this.trilhas = dados || [];
        this.isLoading = false;
      },
      error: () => (this.isLoading = false),
    });

    this.treinamentoService.obterTreinamentosGerencial().subscribe({
      next: (cursos) =>
      (this.cursosDisponiveis = (cursos || []).filter(
        (c: any) => c.ativo === true || c.statusCiclo === 'PUBLICADO'
      )),
    });


    this.treinamentoService.obterEmpresasERP().subscribe({
      next: (emps) => (this.listaEmpresas = emps || []),
    });

    this.treinamentoService.obterCargosERP().subscribe({
      next: (cargos) => (this.listaCargos = cargos || []),
    });

    this.treinamentoService.obterFuncionariosERP().subscribe({
      next: (users) => (this.listaUsuarios = users || []),
    });
  }

  salvarNovaTrilha(): void {
    if (!this.novaTrilha.titulo.trim()) return;
    this.trilhaService.criarTrilha(this.novaTrilha).subscribe({
      next: () => {
        this.alerts.sucesso('Trilha de aprendizagem criada com sucesso!');
        this.novaTrilha = { titulo: '', descricao: '', obrigatoria: true };
        this.exibirFormNovaTrilha = false;
        this.carregarDados();
      },
      error: (err) => this.alerts.erro(err.error?.message || 'Erro ao criar trilha.'),
    });
  }

  confirmarExclusaoTrilha(trilha: any): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        titulo: 'Excluir Trilha de Aprendizagem',
        mensagem: `Deseja realmente excluir a trilha "${trilha.titulo}"? Os cursos individuais não serão apagados.`,
      },
    });

    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) return;
      this.trilhaService.excluirTrilha(Number(trilha.id)).subscribe({
        next: () => {
          this.alerts.sucesso('Trilha removida com sucesso!');
          this.carregarDados();
        },
        error: () => this.alerts.erro('Não foi possível excluir a trilha.'),
      });
    });
  }

  adicionarCursoNaTrilha(trilhaId: number): void {
    const treinamentoId = this.cursoSelecionadoPorTrilha[trilhaId];
    if (!treinamentoId) return;

    this.trilhaService.adicionarTreinamento(trilhaId, Number(treinamentoId)).subscribe({
      next: () => {
        this.alerts.sucesso('Treinamento adicionado à trilha e matrículas sincronizadas!');
        this.cursoSelecionadoPorTrilha[trilhaId] = null;
        this.carregarDados();
      },
      error: () => this.alerts.erro('Erro ao adicionar treinamento na trilha.'),
    });
  }

  removerCursoDaTrilha(trilhaId: number, treinamentoId: number): void {
    this.trilhaService.removerTreinamento(trilhaId, treinamentoId).subscribe({
      next: () => {
        this.alerts.sucesso('Treinamento removido da trilha.');
        this.carregarDados();
      },
      error: () => this.alerts.erro('Erro ao remover treinamento da trilha.'),
    });
  }

  vincularRegraPublico(trilhaId: number): void {
    const f = this.getFormPublico(trilhaId);
    const nomeEmp = this.listaEmpresas.find((e) => String(e.id) === String(f.empresaId))?.nome || '';
    const nomeCargo = this.listaCargos.find((c) => String(c.id) === String(f.cargoId))?.nome || '';
    const nomeUser = this.listaUsuarios.find((u) => Number(u.id) === Number(f.usuarioId))?.nome || '';

    let descricaoRef = '';
    if (f.tipo === 'EMPRESA_CARGO') {
      if (!f.empresaId || !f.cargoId) {
        this.alerts.erro('Selecione tanto a Empresa quanto a Função.');
        return;
      }
      descricaoRef = `${nomeEmp} × ${nomeCargo}`;
    } else if (f.tipo === 'EMPRESA') {
      if (!f.empresaId) {
        this.alerts.erro('Selecione a Empresa.');
        return;
      }
      descricaoRef = `Empresa: ${nomeEmp}`;
    } else if (f.tipo === 'CARGO') {
      if (!f.cargoId) {
        this.alerts.erro('Selecione a Função / Cargo.');
        return;
      }
      descricaoRef = `Função: ${nomeCargo}`;
    } else if (f.tipo === 'USUARIO') {
      if (!f.usuarioId) {
        this.alerts.erro('Selecione o Colaborador.');
        return;
      }
      descricaoRef = `Colaborador: ${nomeUser}`;
    }

    this.trilhaService
      .vincularPublico(trilhaId, {
        tipo: f.tipo,
        empresaId: f.empresaId,
        cargoId: f.cargoId,
        usuarioId: f.usuarioId,
        descricaoRef,
      })
      .subscribe({
        next: () => {
          this.alerts.sucesso('Regra de público vinculada e matrículas sincronizadas!');
          this.formPublicoPorTrilha[trilhaId] = {
            tipo: 'EMPRESA_CARGO',
            empresaId: null,
            cargoId: null,
            usuarioId: null,
          };
          this.carregarDados();
        },
        error: () => this.alerts.erro('Erro ao vincular regra de público na trilha.'),
      });
  }

  removerRegraPublico(publicoId: number): void {
    this.trilhaService.removerPublico(publicoId).subscribe({
      next: () => {
        this.alerts.sucesso('Regra removida da trilha.');
        this.carregarDados();
      },
      error: () => this.alerts.erro('Erro ao remover regra.'),
    });
  }

  alternarPublicacaoTrilha(trilha: any): void {
    const novoStatus = !trilha.ativo;
    if (novoStatus && (!trilha.treinamentos || trilha.treinamentos.length === 0)) {
      this.alerts.erro('Adicione pelo menos 1 treinamento na trilha antes de publicá-la.');
      return;
    }

    this.trilhaService.atualizarTrilha(Number(trilha.id), { ativo: novoStatus }).subscribe({
      next: () => {
        this.alerts.sucesso(
          novoStatus
            ? `Trilha "${trilha.titulo}" publicada e liberada para os colaboradores! 🚀`
            : `Trilha "${trilha.titulo}" movida para Rascunho.`
        );
        this.carregarDados();
      },
      error: (err) => {
        this.alerts.erro(err.error?.message || 'Não foi possível alterar o status da trilha.');
      },
    });
  }

}
