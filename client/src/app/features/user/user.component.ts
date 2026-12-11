import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { UserService } from '../../core/services/user.service';
import { AlertsService } from '../../core/services/alerts.service';
import { environment } from '../../../environments/environment';

// Angular Material Components
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TreinamentoService } from '../../core/services/treinamento.service';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatToolbarModule,
    MatProgressBarModule
  ],
  templateUrl: './user.component.html',
  styleUrl: './user.component.css'
})
export class ControleUsuariosComponent implements OnInit {
  private userService = inject(UserService);
  private alerts = inject(AlertsService);
  private http = inject(HttpClient);
  private treinamentoService = inject(TreinamentoService);

  listaEmpresas: any[] = [];
  listaCargos: any[] = [];

  userDataSource = new MatTableDataSource<any>([]);
  exibirFormularioCadastro = false;
  isLoading = true;
  isSalvando = false;
  isBuscandoCpf = false;

  dadosProtheus: any = null;
  cpfJaConsultado = '';

  usuarioLogadoId: number = 0;
  usuarioLogadoRole: string = '';

  perfisDisponiveis = [
    { valor: 'user', label: 'Colaborador (User)' },
    { valor: 'manager', label: 'Gestor (Manager)' },
    { valor: 'conteudista', label: 'Conteudista' },
    { valor: 'curador', label: 'Curador' },
    { valor: 'admin', label: 'Administrador (Admin)' },
    { valor: 'master', label: 'Master (Super Admin)' },
  ];

  colunasTabela: string[] = ['nome', 'email', 'lotacao', 'cargo', 'role', 'status'];

  novoUsuario = {
    vincularProtheus: true,
    name: '',
    email: '',
    cpf: '',
    role: 'user',
    password: '',
    empresa_id: null as string | null,
    empresa_nome: '',
    cargo_id: null as string | null,
    cargo_nome: '',
    diasValidade: 90 as number | null,
  };


  ngOnInit(): void {
    this.carregarSessaoLogada();
    this.carregarColaboradores();
    this.carregarListasAuxiliares();
  }

  aoSelecionarEmpresaLocal(empresaId: string | null): void {
    this.novoUsuario.empresa_id = empresaId;
    const emp = this.listaEmpresas.find((e) => String(e.id) === String(empresaId));
    this.novoUsuario.empresa_nome = emp ? emp.nome : '';
  }

  aoSelecionarCargoLocal(cargoId: string | null): void {
    this.novoUsuario.cargo_id = cargoId;
    const cargo = this.listaCargos.find((c) => String(c.id) === String(cargoId));
    this.novoUsuario.cargo_nome = cargo ? cargo.nome : '';
  }

  private carregarListasAuxiliares(): void {
    this.treinamentoService.obterEmpresasERP().subscribe({
      next: (emps) => (this.listaEmpresas = emps || []),
    });
    this.treinamentoService.obterCargosERP().subscribe({
      next: (cargos) => (this.listaCargos = cargos || []),
    });
  }

  private carregarSessaoLogada(): void {
    try {
      const token = localStorage.getItem('accessToken');
      if (token && token.split('.').length === 3) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.usuarioLogadoId = Number(payload.id || payload.sub || 0);
        this.usuarioLogadoRole = payload.role || '';
      }
    } catch {
      this.usuarioLogadoId = 0;
      this.usuarioLogadoRole = '';
    }
  }

  podeEditarUsuario(usuario: any): boolean {
    if (!usuario) return false;
    if (Number(usuario.id) === this.usuarioLogadoId) return false;
    if (usuario.role === 'master' && this.usuarioLogadoRole !== 'master') return false;
    return true;
  }

  carregarColaboradores(): void {
    this.isLoading = true;
    this.userService.listarTodosColaboradores().subscribe({
      next: (dados) => {
        this.userDataSource.data = dados;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao buscar colaboradores:', err);
        this.isLoading = false;
      }
    });
  }

  aplicarFiltro(event: Event): void {
    const valorFiltro = (event.target as HTMLInputElement).value;
    this.userDataSource.filter = valorFiltro.trim().toLowerCase();
  }

  aplicarMascaraCpf(event: Event): void {
    const input = event.target as HTMLInputElement;
    let valor = input.value.replace(/\D/g, '').slice(0, 11);

    if (valor.length > 9) {
      valor = valor.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
    } else if (valor.length > 6) {
      valor = valor.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
    } else if (valor.length > 3) {
      valor = valor.replace(/(\d{3})(\d{1,3})/, '$1.$2');
    }

    this.novoUsuario.cpf = valor;
    input.value = valor;

    if (valor.replace(/\D/g, '') !== this.cpfJaConsultado) {
      this.dadosProtheus = null;
    }
  }

  consultarCpfProtheus(): void {
    if (!this.novoUsuario.vincularProtheus) return;

    const cpfLimpo = this.novoUsuario.cpf.replace(/\D/g, '');
    if (cpfLimpo.length !== 11 || this.isBuscandoCpf || cpfLimpo === this.cpfJaConsultado) {
      return;
    }

    this.isBuscandoCpf = true;
    this.cpfJaConsultado = cpfLimpo;

    this.http.get<any>(`${environment.apiUrl}/integracao/protheus/validar-cpf/${cpfLimpo}`).subscribe({
      next: (dados) => {
        this.dadosProtheus = dados;
        if (dados.nome) this.novoUsuario.name = dados.nome;
        if (dados.email) this.novoUsuario.email = dados.email;
        this.isBuscandoCpf = false;
        this.alerts.sucesso(`Vínculo localizado no Protheus: ${dados.nome}`);
      },
      error: (err) => {
        this.dadosProtheus = null;
        this.cpfJaConsultado = '';
        this.isBuscandoCpf = false;
        const msg = err.error?.message || 'CPF não localizado na base ativa do Protheus.';
        this.alerts.erro(msg);
      },
    });
  }
  get formularioValido(): boolean {
    const cpfLimpo = (this.novoUsuario.cpf || '').replace(/\D/g, '');
    return Boolean(
      this.novoUsuario.name?.trim() &&
      this.novoUsuario.email?.trim() &&
      cpfLimpo.length === 11
    );
  }

  salvarUsuario(): void {
    if (!this.formularioValido) {
      this.alerts.erro('Por favor, informe o CPF completo (11 dígitos), nome e e-mail do colaborador.');
      return;
    }

    this.isSalvando = true;

    this.userService.cadastrarNovoColaborador(this.novoUsuario).subscribe({
      next: () => {
        const msgSucesso = this.novoUsuario.vincularProtheus
          ? 'Colaborador validado no Protheus e cadastrado com sucesso! 🏆'
          : 'Colaborador externo/local cadastrado com sucesso sem vínculo Protheus! 🏆';
        this.alerts.sucesso(msgSucesso);
        this.carregarColaboradores();
        this.resetarFormulario();
        this.isSalvando = false;
      },
      error: (err) => {
        console.error('Erro ao salvar colaborador administrativo:', err);
        const msgErro = err.error?.message || 'Falha ao processar o cadastro do usuário.';
        this.alerts.erro(msgErro);
        this.isSalvando = false;
      },
    });
  }

  resetarFormulario(): void {
    this.novoUsuario = {
      vincularProtheus: true,
      name: '',
      email: '',
      cpf: '',
      role: 'user',
      password: '',
      empresa_id: null as string | null,
      empresa_nome: '',
      cargo_id: null as string | null,
      cargo_nome: '',
      diasValidade: 90 as number | null,
    };
    this.dadosProtheus = null;
    this.cpfJaConsultado = '';
    this.exibirFormularioCadastro = false;
  }

  alterarPerfil(usuario: any, novoPerfil: string): void {
    const perfilAnterior = usuario.role;
    if (perfilAnterior === novoPerfil) return;

    this.userService.alterarPerfilAcesso(usuario.id, novoPerfil).subscribe({
      next: () => {
        usuario.role = novoPerfil;
        this.alerts.sucesso(`Perfil de ${usuario.name} atualizado para ${novoPerfil.toUpperCase()}!`);
      },
      error: (err) => {
        usuario.role = perfilAnterior;
        const msg = err.error?.message || 'Não foi possível alterar o perfil de acesso.';
        this.alerts.erro(msg);
      }
    });
  }

  mudarStatus(usuario: any): void {
    const statusAnterior = usuario.ativo;
    this.userService.alternarStatusAcesso(usuario.id).subscribe({
      next: () => {
        usuario.ativo = !statusAnterior;
        this.alerts.sucesso(`Status de ${usuario.name} alterado com sucesso!`);
      },
      error: (err) => {
        usuario.ativo = statusAnterior;
        const msg = err.error?.message || 'Não foi possível alterar o status de acesso.';
        this.alerts.erro(msg);
      }
    });
  }

  obterStatusVigencia(usuario: any): {
    possuiPrazo: boolean;
    label: string;
    cor: string;
    bg: string;
    borda: string;
  } {
    if (!usuario?.acesso_expira_em) {
      return { possuiPrazo: false, label: '', cor: '', bg: '', borda: '' };
    }

    const expira = new Date(usuario.acesso_expira_em);
    const agora = new Date();
    const diffMs = expira.getTime() - agora.getTime();
    const diasRestantes = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const dataFmt = expira.toLocaleDateString('pt-BR');

    if (diasRestantes <= 0) {
      return {
        possuiPrazo: true,
        label: `Expirado (${dataFmt})`,
        cor: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.14)',
        borda: 'rgba(239, 68, 68, 0.35)',
      };
    }

    if (diasRestantes <= 10) {
      return {
        possuiPrazo: true,
        label: `Expira em ${diasRestantes}d (${dataFmt})`,
        cor: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.15)',
        borda: 'rgba(245, 158, 11, 0.4)',
      };
    }

    return {
      possuiPrazo: true,
      label: `Vigente até ${dataFmt}`,
      cor: '#10b981',
      bg: 'rgba(16, 185, 129, 0.14)',
      borda: 'rgba(16, 185, 129, 0.35)',
    };
  }

  renovarAcesso(usuario: any, dias: number = 90): void {
    this.userService.renovarAcessoExterno(Number(usuario.id), dias).subscribe({
      next: (res) => {
        usuario.ativo = true;
        usuario.acesso_expira_em = res.acesso_expira_em;
        const novaData = new Date(res.acesso_expira_em).toLocaleDateString('pt-BR');
        this.alerts.sucesso(`Acesso de ${usuario.name} renovado por +${dias} dias (até ${novaData})!`);
      },
      error: (err) => {
        this.alerts.erro(err.error?.message || 'Não foi possível renovar o acesso.');
      },
    });
  }



}
