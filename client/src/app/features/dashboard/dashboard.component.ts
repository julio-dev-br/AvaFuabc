import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TreinamentoService } from '../../core/services/treinamento.service';
import { NotificationService } from '../../core/services/notification.service';
import { AuthService } from '../../core/services/auth.service';

import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CargaHorariaPipe } from '../../shared/pipes/carga-horaria.pipe';

// Angular Material Components para o Dashboard
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AlertsService } from '../../core/services/alerts.service';
import { TrilhaService } from '../../core/services/trilha.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    CargaHorariaPipe,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    MatMenuModule,
    MatTooltipModule,
    MatBadgeModule,
    MatInputModule,
    MatFormFieldModule,
    MatProgressBarModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private treinamentoService = inject(TreinamentoService);
  private notificationService = inject(NotificationService);
  private authService = inject(AuthService);
  private alerts = inject(AlertsService);
  private http = inject(HttpClient);
  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);
  private trilhaService = inject(TrilhaService);

  minhasTrilhas: any[] = [];

  public descricaoExpandida: Record<number, boolean> = {};

  private readonly apiUrl = `${environment.apiUrl}`;

  subAbaCursos: 'treinamentos' | 'trilhas' = 'treinamentos';

  filtroTextoTrilhas: string = '';
  paginaAtualTrilhas: number = 1;
  itensPorPaginaTrilhas: number = 6;

  get minhasTrilhasExibidas(): any[] {
    const busca = this.filtroTextoTrilhas.toLowerCase().trim();
    const filtradas = this.minhasTrilhas.filter(
      (t) =>
        t.titulo?.toLowerCase().includes(busca) ||
        t.descricao?.toLowerCase().includes(busca)
    );

    const maxPaginas = Math.ceil(filtradas.length / this.itensPorPaginaTrilhas) || 1;
    if (this.paginaAtualTrilhas > maxPaginas) {
      this.paginaAtualTrilhas = 1;
    }

    const inicio = (this.paginaAtualTrilhas - 1) * this.itensPorPaginaTrilhas;
    return filtradas.slice(inicio, inicio + this.itensPorPaginaTrilhas);
  }

  get totalPaginasTrilhas(): number {
    const busca = this.filtroTextoTrilhas.toLowerCase().trim();
    const filtradas = this.minhasTrilhas.filter(
      (t) =>
        t.titulo?.toLowerCase().includes(busca) ||
        t.descricao?.toLowerCase().includes(busca)
    );
    return Math.ceil(filtradas.length / this.itensPorPaginaTrilhas) || 1;
  }

  proximaPaginaTrilhas(): void {
    if (this.paginaAtualTrilhas < this.totalPaginasTrilhas) {
      this.paginaAtualTrilhas++;
    }
  }

  paginaAnteriorTrilhas(): void {
    if (this.paginaAtualTrilhas > 1) {
      this.paginaAtualTrilhas--;
    }
  }


  // Arrays estruturais que guardam os dados vindos do banco PostgreSQL
  treinamentos: any[] = [];
  notificacoes: any[] = [];
  rankingAlunos: any[] = [];
  minhasMedalhas: any[] = [];
  isLoading = true;

  // Variáveis de Controle de Busca e Paginação Matemática
  filtroTexto: string = '';
  paginaAtual: number = 1;
  itensPorPagina: number = 5;

  // Controladores de Estado da Nova Sidebar SaaS e Responsividade Mobile
  abaAtiva: string = 'cursos';
  isSidebarAberta: boolean = true;
  isMobile: boolean = false;

  // Objeto recheado dinamicamente pelo PostgreSQL via Prisma
  usuario = {
    nome: '',
    email: '',
    empresa: '',
    unidade: '',
    cargo: '',
    avatarUrl: 'https://depositphotos.com'
  };

  // Escuta nativamente o redimensionamento do navegador para adequar a tela para Mobile!
  @HostListener('window:resize')
  onResize(): void {
    this.verificarTamanhoTela();
  }

  // Monitora a URL da Master Page a cada clique da Sidebar
  ngOnInit(): void {
    this.verificarTamanhoTela();
    this.carregarNotificacoes();
    this.carregarDadosPerfilReal(); // Carrega os dados reais do rodapé no boot inicial

    // Se a URL mudar, chaveia a aba dinamicamente!
    this.router.events.subscribe(() => {
      const urlAtual = this.router.url;
      if (urlAtual.includes('progresso')) {
        this.mudarAba('progresso');
      } else {
        this.mudarAba('cursos');
      }
    });

    // Carga inicial de segurança com base na URL do momento do boot
    const urlBoot = this.router.url;
    this.mudarAba(urlBoot.includes('progresso') ? 'progresso' : 'cursos');
  }

  private verificarTamanhoTela(): void {
    this.isMobile = window.innerWidth <= 768;
    if (this.isMobile) {
      this.isSidebarAberta = false; // Fecha a barra por padrão no celular para dar espaço
    } else {
      this.isSidebarAberta = true;  // Mantém aberta fixada na lateral do computador
    }
  }

  // Reabastece o estado do Postgres conforme o aluno navega
  mudarAba(aba: string): void {
    this.abaAtiva = aba;

    if (this.isMobile) {
      this.isSidebarAberta = false; // Auto-fecha a barra no mobile após o clique para liberar a tela
    }

    if (aba === 'cursos') {
      this.carregarCursos();
    }
    if (aba === 'progresso') {
      this.carregarGamificacao();
    }
    if (aba === 'kanban') {
      this.abrirKanban();
    }
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken');
    return new HttpHeaders({ 'Authorization': `Bearer ${token}` });
  }

  carregarDadosPerfilReal(): void {
    this.http.get<any>(`${this.apiUrl}/user/perfil/me`, { headers: this.getHeaders() }).subscribe({
      next: (dados) => {

        this.usuario.nome = dados.nome;
        this.usuario.email = dados.email;

        if (dados.avatarUrl) {
          this.usuario.avatarUrl = dados.avatarUrl;
        }
      },
      error: (err) => {
        console.error('Erro ao carregar dados cadastrais do Postgres:', err);
      }
    });
  }

  get treinamentosExibidos(): any[] {
    const textoBusca = this.filtroTexto.toLowerCase().trim();

    // 1. Filtra a lista com base no que foi digitado na barra de pesquisa
    const filtrados = this.treinamentos.filter(curso =>
      curso.titulo?.toLowerCase().includes(textoBusca)
    );

    // 2. Trava de Segurança: impede que a paginação quebre se o usuário filtrar e estiver em uma página alta
    const maxPaginas = Math.ceil(filtrados.length / this.itensPorPagina) || 1;
    if (this.paginaAtual > maxPaginas) {
      this.paginaAtual = 1;
    }

    // 3. Executa o fatiamento matemático do array (limites da paginação)
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
    const fim = inicio + this.itensPorPagina;

    return filtrados.slice(inicio, fim);
  }

  // Calcula dinamicamente o número total de páginas baseado no filtro ativo
  get totalPaginas(): number {
    const textoBusca = this.filtroTexto.toLowerCase().trim();
    const filtrados = this.treinamentos.filter(curso =>
      curso.titulo?.toLowerCase().includes(textoBusca)
    );
    return Math.ceil(filtrados.length / this.itensPorPagina) || 1;
  }

  get totalTreinamentosFiltrados(): number {
    const textoBusca = this.filtroTexto.toLowerCase().trim();
    return this.treinamentos.filter(curso =>
      curso.titulo?.toLowerCase().includes(textoBusca)
    ).length;
  }

  // A SINTONIA PREMIUM DO CLIQUE: Matrícula automatizada antes de abrir o player!
  acessarCurso(treinamentoId: number): void {
    this.isLoading = true;

    this.treinamentoService.matricularAluno(treinamentoId).subscribe({
      next: (res) => {

        this.alerts.sucesso('Treinamento iniciado! Bons estudos.');

        this.router.navigate(['/dashboard/curso', treinamentoId]);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao inicializar matrícula no NestJS:', err);
        this.isLoading = false;

        if (err.status === 400 || err.error?.message?.includes('já matriculado')) {

          this.router.navigate(['/dashboard/curso', treinamentoId]);
        } else {
          this.alerts.erro('Não foi possível iniciar este treinamento. Tente novamente.');
        }
      }
    });
  }

  // Métodos executivos de navegação das páginas
  proximaPagina(): void {
    if (this.paginaAtual < this.totalPaginas) {
      this.paginaAtual++;
    }
  }

  paginaAnterior(): void {
    if (this.paginaAtual > 1) {
      this.paginaAtual--;
    }
  }

  modoVisualizacaoAluno: 'cards' | 'lista' =
    (localStorage.getItem('ava_catalogo_aluno_view') as 'cards' | 'lista') || 'cards';

  alterarModoVisualizacaoAluno(modo: 'cards' | 'lista'): void {
    this.modoVisualizacaoAluno = modo;
    localStorage.setItem('ava_catalogo_aluno_view', modo);
  }

  obterProgressoCurso(curso: any): number {
    const progresso = curso?.matriculas?.[0]?.progresso ?? 0;
    return Math.min(100, Math.max(0, Math.round(Number(progresso) || 0)));
  }

  obterStatusCurso(curso: any): string {
    const pct = this.obterProgressoCurso(curso);
    if (pct >= 100 || curso?.matriculas?.[0]?.status === 'CONCLUIDO') return 'Concluído';
    if (pct > 0 || (curso?.matriculas && curso.matriculas.length > 0)) return 'Em andamento';
    return 'Não iniciado';
  }


  isAdmin(): boolean {
    const role = (this.authService.getUserRole() || '').toLowerCase();
    return ['master', 'curador', 'conteudista', 'admin', 'manager'].includes(role);
  }

  podeGerenciarUsuarios(): boolean {
    const role = (this.authService.getUserRole() || '').toLowerCase();
    return role === 'master' || role === 'admin';
  }



  carregarCursos(): void {
    this.treinamentoService.obterTreinamentosDisponiveis().subscribe({
      next: (dados) => {
        this.treinamentos = dados;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao buscar treinamentos:', err);
        this.isLoading = false;
      },
    });

    this.carregarMinhasTrilhas();
  }

  carregarMinhasTrilhas(): void {
    this.trilhaService.listarMinhasTrilhas().subscribe({
      next: (trilhas) => {
        this.minhasTrilhas = trilhas || [];
      },
      error: (err) => {
        console.error('Erro ao carregar trilhas do colaborador:', err);
      },
    });
  }

  iniciarProximaEtapaTrilha(trilha: any): void {
    const etapas = trilha?.etapas || [];
    if (etapas.length === 0) return;

    const pendente = etapas.find((e: any) => e.status !== 'CONCLUIDO' && Number(e.progresso || 0) < 100);
    const alvo = pendente || etapas[0];
    if (alvo?.treinamentoId) {
      this.acessarCurso(Number(alvo.treinamentoId));
    }
  }

  carregarNotificacoes(): void {
    this.notificationService.buscarNaoLidas().subscribe({
      next: (dados: any[]) => {
        this.notificacoes = dados;
      },
      error: (err: any) => {
        console.error('Erro ao carregar notificações:', err);
      }
    });
  }

  carregarGamificacao(): void {
    this.isLoading = true;
    this.treinamentoService.obterDadosGamificacao().subscribe({
      next: (res) => {
        this.rankingAlunos = res.ranking || [];
        this.minhasMedalhas = res.medalhas || [];

        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao buscar gamificação:', err);
        this.isLoading = false;
      }
    });
  }

  marcarLida(id: number): void {
    this.notificationService.marcarComoLida(id).subscribe({
      next: () => {
        this.notificacoes = this.notificacoes.filter(n => n.id !== id);
      },
      error: (err: any) => {
        console.error('Erro ao marcar notificação como lida:', err);
      }
    });
  }

  abrirKanban(): void {
    // Aponta o caminho relativo da rota filha
    this.router.navigate(['/dashboard/kanban']);
  }

  logout(): void {
    localStorage.removeItem('accessToken');
    this.router.navigate(['/login']);
  }

} 
