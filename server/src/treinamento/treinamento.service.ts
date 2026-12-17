import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TreinamentoService {
  constructor(private prisma: PrismaService) { }

  async findAvailableForUser(user: any) {
    const filtrosPublico: any[] = [];

    if (user.empresa_id) {
      filtrosPublico.push({ tipo: 'EMPRESA', referencia_id: BigInt(user.empresa_id) });
    }
    if (user.unidade_id) {
      filtrosPublico.push({ tipo: 'UNIDADE', referencia_id: BigInt(user.unidade_id) });
    }
    if (user.departamento_id) {
      filtrosPublico.push({ tipo: 'DEPARTAMENTO', referencia_id: BigInt(user.departamento_id) });
    }
    if (user.cargo_id) {
      filtrosPublico.push({ tipo: 'CARGO', referencia_id: BigInt(user.cargo_id) });
    }
    if (user.usuario_externo_id) {
      filtrosPublico.push({ tipo: 'USUARIO', referencia_id: BigInt(user.usuario_externo_id) });
    }

    return this.prisma.treinamento.findMany({
      where: {
        ativo: true,
        OR: [
          {
            publicos: {
              none: {}
            }
          },
          {
            publicos: {
              some: {
                OR: filtrosPublico
              }
            }
          }
        ]
      },
      include: {
        modulos: {
          orderBy: { ordem: 'asc' },
          include: {
            aulas: {
              orderBy: { ordem: 'asc' },
              include: {
                materiais: true
              }
            }
          }
        },
        matriculas: {
          where: { usuario_id: user.id }
        }
      },
    });
  }

  async criar(
    data: {
      titulo: string;
      descricao?: string;
      carga_horaria: number;
      obrigatorio: boolean;
      certificado?: boolean;
      exige_avaliacao?: boolean;
      habilitar_chat?: boolean;
      habilitar_forum?: boolean;
    },
    usuarioId?: number,
  ) {
    const novoCurso = await this.prisma.treinamento.create({
      data: {
        titulo: data.titulo,
        descricao: data.descricao || null,
        carga_horaria: Number(data.carga_horaria),
        obrigatorio: data.obrigatorio,
        ativo: false,
        status_homologacao: 'RASCUNHO',
        criado_por_id: usuarioId ? Number(usuarioId) : null,
        certificado: data.certificado !== undefined ? Boolean(data.certificado) : true,
        exige_avaliacao: data.exige_avaliacao !== undefined ? Boolean(data.exige_avaliacao) : true,
        habilitar_chat: data.habilitar_chat !== undefined ? Boolean(data.habilitar_chat) : true,
        habilitar_forum: data.habilitar_forum !== undefined ? Boolean(data.habilitar_forum) : true,
      },
    });

    if (usuarioId) {
      let colunaRascunho = await this.prisma.kanbanColuna.findFirst({
        where: { ordem: 1 },
        orderBy: { id: 'asc' },
      });

      if (!colunaRascunho) {
        colunaRascunho = await this.prisma.kanbanColuna.create({
          data: {
            usuario_id: Number(usuarioId),
            titulo: '📝 Em Produção / Rascunho',
            ordem: 1,
            cor: '#64748b',
          },
        });
      }

      const maiorOrdem = await this.prisma.kanbanCard.aggregate({
        where: { coluna_id: colunaRascunho.id },
        _max: { ordem: true },
      });

      await this.prisma.kanbanCard.create({
        data: {
          coluna_id: colunaRascunho.id,
          treinamento_id: novoCurso.id,
          titulo: novoCurso.titulo,
          descricao: novoCurso.descricao || 'Treinamento em fase de elaboração na Fábrica de Conteúdos.',
          ordem: (maiorOrdem._max.ordem || 0) + 1,
        },
      });
    }

    return novoCurso;
  }


  async criarModulo(data: { treinamentoId: number; titulo: string; ordem: number }) {
    return this.prisma.modulo.create({
      data: {
        treinamento_id: Number(data.treinamentoId),
        titulo: data.titulo,
        ordem: Number(data.ordem)
      }
    });
  }

  private normalizarVideoUrlOpcional(videoUrl?: string | null): string {
    const urlCrua = videoUrl ? String(videoUrl).trim() : '';
    if (!urlCrua) {
      return '';
    }

    const regexYoutube =
      /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/)([a-zA-Z0-9_-]{11})/;
    const resultadoMatch = urlCrua.match(regexYoutube);

    const idVideoPuro = resultadoMatch
      ? resultadoMatch[1]
      : urlCrua.replace(/[^a-zA-Z0-9_-]/g, '').slice(-11);

    if (!idVideoPuro) {
      return '';
    }

    const dominio = 'youtube.com';
    return `https://${dominio}/embed/${idVideoPuro.trim()}?enablejsapi=1`;
  }

  async criarAula(data: { moduloId: number; titulo: string; descricao?: string; videoUrl?: string; ordem: number }) {
    const urlFinal = this.normalizarVideoUrlOpcional(data.videoUrl);

    return this.prisma.aula.create({
      data: {
        modulo_id: Number(data.moduloId),
        titulo: data.titulo,
        descricao: data.descricao || null,
        video_url: urlFinal,
        ordem: Number(data.ordem)
      }
    });
  }

  async atualizarCurso(
    id: number,
    data: {
      titulo?: string;
      descricao?: string;
      carga_horaria?: number;
      obrigatorio?: boolean;
      certificado?: boolean;
      exige_avaliacao?: boolean;
      habilitar_chat?: boolean;
      habilitar_forum?: boolean;
    },
  ) {
    return this.prisma.treinamento.update({
      where: { id: Number(id) },
      data: {
        ...(data.titulo !== undefined ? { titulo: data.titulo } : {}),
        ...(data.descricao !== undefined ? { descricao: data.descricao } : {}),
        ...(data.carga_horaria !== undefined ? { carga_horaria: Number(data.carga_horaria) } : {}),
        ...(data.obrigatorio !== undefined ? { obrigatorio: Boolean(data.obrigatorio) } : {}),
        ...(data.certificado !== undefined ? { certificado: Boolean(data.certificado) } : {}),
        ...(data.exige_avaliacao !== undefined ? { exige_avaliacao: Boolean(data.exige_avaliacao) } : {}),
        ...(data.habilitar_chat !== undefined ? { habilitar_chat: Boolean(data.habilitar_chat) } : {}),
        ...(data.habilitar_forum !== undefined ? { habilitar_forum: Boolean(data.habilitar_forum) } : {}),
      },
    });
  }


  async atualizarModulo(id: number, data: { titulo?: string; ordem?: number }) {
    return this.prisma.modulo.update({
      where: { id: Number(id) },
      data: {
        ...(data.titulo !== undefined ? { titulo: data.titulo } : {}),
        ...(data.ordem !== undefined ? { ordem: Number(data.ordem) } : {}),
      },
    });
  }

  async excluirModulo(moduloId: number, user: any) {
    const idNum = Number(moduloId);
    const modulo = await this.prisma.modulo.findUnique({
      where: { id: idNum },
      select: { id: true, titulo: true, treinamento_id: true },
    });

    if (!modulo) {
      throw new NotFoundException('Módulo não localizado.');
    }

    const curso = await this.validarPermissaoEdicaoCurso(Number(modulo.treinamento_id), user, true);

    if (curso.ativo || curso.status_homologacao === 'PUBLICADO') {
      throw new BadRequestException('Não é permitido excluir módulos de um treinamento já publicado.');
    }

    return this.prisma.$transaction(async (tx) => {
      const aulas = await tx.aula.findMany({
        where: { modulo_id: idNum },
        select: { id: true },
      });
      const aulaIds = aulas.map((a) => a.id);

      if (aulaIds.length > 0) {
        await tx.quiz.deleteMany({ where: { aula_id: { in: aulaIds } } });
        await tx.material.deleteMany({ where: { aula_id: { in: aulaIds } } });
        await tx.aula.deleteMany({ where: { id: { in: aulaIds } } });
      }

      await tx.modulo.delete({ where: { id: idNum } });

      const modulosRestantes = await tx.modulo.findMany({
        where: { treinamento_id: modulo.treinamento_id },
        orderBy: [{ ordem: 'asc' }, { id: 'asc' }],
        select: { id: true },
      });

      for (let i = 0; i < modulosRestantes.length; i++) {
        await tx.modulo.update({
          where: { id: modulosRestantes[i].id },
          data: { ordem: i + 1 },
        });
      }

      return {
        success: true,
        message: `Módulo "${modulo.titulo}" e seus conteúdos foram excluídos com sucesso.`,
      };
    });
  }

  async atualizarAula(id: number, data: { titulo?: string; descricao?: string; videoUrl?: string; ordem?: number }) {
    const urlFinal =
      data.videoUrl !== undefined
        ? this.normalizarVideoUrlOpcional(data.videoUrl)
        : undefined;

    return this.prisma.aula.update({
      where: { id: Number(id) },
      data: {
        ...(data.titulo !== undefined ? { titulo: data.titulo } : {}),
        ...(data.descricao !== undefined ? { descricao: data.descricao } : {}),
        ...(urlFinal !== undefined ? { video_url: urlFinal } : {}),
        ...(data.ordem !== undefined ? { ordem: Number(data.ordem) } : {}),
      },
    });
  }

  async excluirRascunho(treinamentoId: number, user: any) {
    const idNum = Number(treinamentoId);
    const curso = await this.validarPermissaoEdicaoCurso(idNum, user, false);

    if (curso.ativo || curso.status_homologacao === 'PUBLICADO') {
      throw new BadRequestException('Treinamentos já publicados não podem ser excluídos.');
    }

    const totalMatriculas = await this.prisma.matricula.count({
      where: { treinamento_id: idNum },
    });

    if (totalMatriculas > 0) {
      throw new BadRequestException('Este treinamento já possui matrículas vinculadas e não pode ser removido.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.kanbanCard.deleteMany({ where: { treinamento_id: idNum } });
      await tx.treinamentoPublico.deleteMany({ where: { treinamento_id: idNum } });

      const modulos = await tx.modulo.findMany({
        where: { treinamento_id: idNum },
        select: { id: true },
      });
      const moduloIds = modulos.map((m) => m.id);

      if (moduloIds.length > 0) {
        const aulas = await tx.aula.findMany({
          where: { modulo_id: { in: moduloIds } },
          select: { id: true },
        });
        const aulaIds = aulas.map((a) => a.id);

        if (aulaIds.length > 0) {
          await tx.quiz.deleteMany({ where: { aula_id: { in: aulaIds } } });
          await tx.material.deleteMany({ where: { aula_id: { in: aulaIds } } });
          await tx.aula.deleteMany({ where: { id: { in: aulaIds } } });
        }

        await tx.modulo.deleteMany({ where: { id: { in: moduloIds } } });
      }

      await tx.treinamento.delete({ where: { id: idNum } });

      return {
        success: true,
        message: `Rascunho "${curso.titulo}" excluído permanentemente com sucesso.`,
      };
    });
  }

  async vincularPublico(data: {
    treinamentoId: number;
    tipo: 'EMPRESA' | 'UNIDADE' | 'DEPARTAMENTO' | 'CARGO' | 'USUARIO';
    referenciaId: number
  }) {
    const novaRegra = await this.prisma.treinamentoPublico.create({
      data: {
        treinamento_id: Number(data.treinamentoId),
        tipo: data.tipo,
        referencia_id: Number(data.referenciaId)
      }
    });

    const treinamento = await this.prisma.treinamento.findUnique({
      where: { id: Number(data.treinamentoId) },
      select: { ativo: true }
    });

    if (treinamento && treinamento.ativo) {
      const queryFiltroUser: any = { ativo: true };
      const refIdBigInt = BigInt(data.referenciaId);

      if (data.tipo === 'EMPRESA') queryFiltroUser.empresa_id = refIdBigInt;
      if (data.tipo === 'UNIDADE') queryFiltroUser.unidade_id = refIdBigInt;
      if (data.tipo === 'DEPARTAMENTO') queryFiltroUser.departamento_id = refIdBigInt;
      if (data.tipo === 'CARGO') queryFiltroUser.cargo_id = refIdBigInt;
      if (data.tipo === 'USUARIO') queryFiltroUser.id = Number(data.referenciaId);

      const usuariosAfetados = await this.prisma.user.findMany({
        where: queryFiltroUser,
        select: { id: true }
      });

      for (const usuario of usuariosAfetados) {
        await this.prisma.matricula.upsert({
          where: {
            usuario_id_treinamento_id: {
              usuario_id: usuario.id,
              treinamento_id: Number(data.treinamentoId)
            }
          },
          update: {},
          create: {
            usuario_id: usuario.id,
            treinamento_id: Number(data.treinamentoId),
            status: 'EM_ANDAMENTO',
            progresso: 0
          }
        });
      }
    }

    return novaRegra;
  }

  private async moverOuCriarCardKanban(
    treinamento: { id: number; titulo: string; descricao?: string | null },
    colunaDestinoId: number,
  ) {
    const cardExistente = await this.prisma.kanbanCard.findFirst({
      where: { treinamento_id: treinamento.id },
      orderBy: { id: 'desc' },
    });

    const maiorOrdem = await this.prisma.kanbanCard.aggregate({
      where: { coluna_id: colunaDestinoId },
      _max: { ordem: true },
    });
    const proximaOrdem = (maiorOrdem._max.ordem || 0) + 1;

    if (cardExistente) {
      return this.prisma.kanbanCard.update({
        where: { id: cardExistente.id },
        data: {
          coluna_id: colunaDestinoId,
          titulo: treinamento.titulo,
          descricao: treinamento.descricao || cardExistente.descricao,
          ordem: proximaOrdem,
        },
      });
    }

    return this.prisma.kanbanCard.create({
      data: {
        coluna_id: colunaDestinoId,
        treinamento_id: treinamento.id,
        titulo: treinamento.titulo,
        descricao: treinamento.descricao || 'Treinamento gerenciado pela Fábrica de Conteúdos.',
        ordem: proximaOrdem,
      },
    });
  }

  private async validarPermissaoEdicaoCurso(treinamentoId: number, user: any, bloquearSeEmHomologacao = true) {
    const curso = await this.prisma.treinamento.findUnique({
      where: { id: Number(treinamentoId) },
    });

    if (!curso) {
      throw new NotFoundException('Treinamento não localizado.');
    }

    const role = String(user?.role || '').toUpperCase();
    const userId = Number(user?.id);

    if (role === 'MANAGER') {
      throw new ForbiddenException('Perfil Gerencial possui acesso apenas de leitura ao catálogo.');
    }

    if (role === 'CONTEUDISTA') {
      if (Number(curso.criado_por_id) !== userId) {
        throw new ForbiddenException('Você só pode editar ou gerenciar treinamentos criados por você.');
      }
      if (bloquearSeEmHomologacao && curso.status_homologacao === 'EM_HOMOLOGACAO') {
        throw new ForbiddenException('Este treinamento está em análise pela Curadoria e não pode ser alterado no momento.');
      }
    }

    return curso;
  }

  async listarTreinamentosGerencial(user?: any) {
    const role = String(user?.role || '').toUpperCase();
    const filtroWhere: any = {};

    if (role === 'CONTEUDISTA' && user?.id) {
      filtroWhere.criado_por_id = Number(user.id);
    }

    const cursos = await this.prisma.treinamento.findMany({
      where: filtroWhere,
      orderBy: { id: 'desc' },
      include: {
        _count: {
          select: { modulos: true },
        },
      },
    });

    return cursos.map((c) => {
      let statusCiclo: 'PUBLICADO' | 'EM_HOMOLOGACAO' | 'AJUSTES_SOLICITADOS' | 'SUSPENSO' | 'RASCUNHO' = 'RASCUNHO';
      if (c.ativo || c.status_homologacao === 'PUBLICADO') {
        statusCiclo = 'PUBLICADO';
      } else if (c.status_homologacao === 'SUSPENSO') {
        statusCiclo = 'SUSPENSO';
      } else if (c.status_homologacao === 'EM_HOMOLOGACAO') {
        statusCiclo = 'EM_HOMOLOGACAO';
      } else if (c.status_homologacao === 'AJUSTES_SOLICITADOS') {
        statusCiclo = 'AJUSTES_SOLICITADOS';
      }

      return {
        id: c.id,
        titulo: c.titulo,
        descricao: c.descricao || '',
        carga_horaria: c.carga_horaria,
        obrigatorio: c.obrigatorio,
        certificado: c.certificado,
        exige_avaliacao: c.exige_avaliacao,
        habilitar_chat: c.habilitar_chat,
        habilitar_forum: c.habilitar_forum,
        ativo: c.ativo,
        criado_por_id: c.criado_por_id,
        status_homologacao: c.status_homologacao,
        parecer_curadoria: c.parecer_curadoria || null,
        statusCiclo,
        totalModulos: c._count?.modulos || 0,
      };
    });
  }

  async listarProjetosAdmin() {
    const projetos = await this.prisma.treinamento.findMany({
      include: {
        kanban_cards: { include: { coluna: true }, orderBy: { id: 'desc' }, take: 1 },
        _count: { select: { modulos: true, publicos: true } },
      },
      orderBy: { id: 'desc' },
    });

    return projetos.map((p) => {
      const cardPrimeiro = p.kanban_cards?.[0] || null;
      const statusReal = p.ativo ? 'PUBLICADO' : (p.status_homologacao || 'RASCUNHO');

      let estagioFallback = '📝 Em Produção / Rascunho';
      let corFallback = '#64748b';
      let estagioIdFallback = 1;

      if (statusReal === 'EM_HOMOLOGACAO') {
        estagioFallback = '🔍 Em Homologação';
        corFallback = '#f59e0b';
        estagioIdFallback = 2;
      } else if (statusReal === 'AJUSTES_SOLICITADOS') {
        estagioFallback = '⚠️ Ajustes Solicitados';
        corFallback = '#ef4444';
        estagioIdFallback = 1;
      } else if (statusReal === 'PUBLICADO') {
        estagioFallback = '🚀 Cursos Publicados';
        corFallback = '#10b981';
        estagioIdFallback = 3;
      } else if (statusReal === 'SUSPENSO') {
        estagioFallback = '🛑 Suspenso (Compliance)';
        corFallback = '#ef4444';
        estagioIdFallback = 1;
      }

      return {
        id: p.id,
        titulo: p.titulo,
        descricao: p.descricao,
        cargaHoraria: p.carga_horaria,
        ativo: p.ativo,
        statusHomologacao: statusReal,
        parecerCuradoria: p.parecer_curadoria || null,
        totalModulos: p._count.modulos,
        totalRegrasPublico: p._count.publicos,
        estagioId: cardPrimeiro ? Number(cardPrimeiro.coluna_id) : estagioIdFallback,
        estagioNome: cardPrimeiro?.coluna?.titulo || estagioFallback,
        estagioCor: cardPrimeiro?.coluna?.cor || corFallback,
      };
    });
  }

  async removerVinculoPublico(vinculoId: number) {
    const vinculoExistente = await this.prisma.treinamentoPublico.findUnique({
      where: { id: Number(vinculoId) },
    });
    if (!vinculoExistente) throw new NotFoundException('Esta regra de vínculo organizacional não foi localizada.');

    await this.prisma.treinamentoPublico.delete({ where: { id: Number(vinculoId) } });
    return { success: true, message: 'Vínculo removido com sucesso!' };
  }

  async enviarParaCuradoria(treinamentoId: number, usuarioId: number) {
    const curso = await this.prisma.treinamento.findUnique({
      where: { id: Number(treinamentoId) },
      include: {
        modulos: {
          include: {
            aulas: {
              select: { id: true },
            },
          },
        },
      },
    });

    if (!curso) {
      throw new NotFoundException('Treinamento não localizado para envio à curadoria.');
    }

    const aulas = curso.modulos.flatMap((m) => m.aulas);
    if (aulas.length === 0) {
      throw new BadRequestException(
        'Adicione pelo menos uma unidade (videoaula ou material de apoio) antes de enviar para a Curadoria.',
      );
    }

    let colunaRevisao = await this.prisma.kanbanColuna.findFirst({
      where: {
        OR: [
          { ordem: 2 },
          { titulo: { contains: 'Revisão', mode: 'insensitive' } },
          { titulo: { contains: 'Curadoria', mode: 'insensitive' } },
          { titulo: { contains: 'Homolog', mode: 'insensitive' } },
        ],
      },
      orderBy: { id: 'asc' },
    });

    if (!colunaRevisao) {
      colunaRevisao = await this.prisma.kanbanColuna.create({
        data: {
          usuario_id: Number(usuarioId),
          titulo: '🔍 Em Homologação',
          ordem: 2,
          cor: '#f59e0b',
        },
      });
    }

    const cursoAtualizado = await this.prisma.treinamento.update({
      where: { id: curso.id },
      data: {
        ativo: false,
        status_homologacao: 'EM_HOMOLOGACAO',
        parecer_curadoria: null,
      },
    });

    await this.moverOuCriarCardKanban(cursoAtualizado, colunaRevisao.id);

    const todosUsuarios = await this.prisma.user.findMany({
      select: { id: true, role: true },
    });

    const aprovadores = todosUsuarios.filter((u) =>
      ['CURADOR', 'MASTER'].includes(String(u.role || '').toUpperCase()),
    );

    if (aprovadores.length > 0) {
      await Promise.all(
        aprovadores.map((ap) =>
          this.prisma.notification.create({
            data: {
              usuario_id: ap.id,
              titulo: `Aguardando homologação: ${curso.titulo}`,
              mensagem: 'Um novo treinamento foi submetido para auditoria e aprovação na Curadoria.',
              lida: false,
            },
          }),
        ),
      );
    }

    return {
      success: true,
      treinamentoId: curso.id,
      status: 'EM_HOMOLOGACAO',
      message: 'Treinamento enviado para homologação da Curadoria! Ele ficará visível aos colaboradores após aprovação.',
    };
  }

  async devolverParaAjustes(treinamentoId: number, parecer: string, curadorId: number) {
    if (!parecer || parecer.trim().length < 5) {
      throw new BadRequestException('Informe um parecer técnico claro (mínimo 5 caracteres) para orientar os ajustes.');
    }

    const curso = await this.prisma.treinamento.findUnique({
      where: { id: Number(treinamentoId) },
    });

    if (!curso) {
      throw new NotFoundException('Treinamento não localizado para devolução.');
    }

    let colunaRascunho = await this.prisma.kanbanColuna.findFirst({
      where: { ordem: 1 },
      orderBy: { id: 'asc' },
    });

    if (!colunaRascunho) {
      colunaRascunho = await this.prisma.kanbanColuna.create({
        data: {
          usuario_id: Number(curadorId),
          titulo: '📝 Em Produção / Ajustes',
          ordem: 1,
          cor: '#f59e0b',
        },
      });
    }

    const cursoDevolvido = await this.prisma.treinamento.update({
      where: { id: curso.id },
      data: {
        ativo: false,
        status_homologacao: 'AJUSTES_SOLICITADOS',
        parecer_curadoria: parecer.trim(),
      },
    });

    await this.moverOuCriarCardKanban(cursoDevolvido, colunaRascunho.id);

    if (curso.criado_por_id) {
      await this.prisma.notification.create({
        data: {
          usuario_id: curso.criado_por_id,
          titulo: `Ajustes solicitados: ${curso.titulo}`,
          mensagem: `A Curadoria devolveu o treinamento para revisão: "${parecer.trim()}"`,
        },
      });
    }

    return {
      success: true,
      treinamentoId: curso.id,
      status: 'AJUSTES_SOLICITADOS',
      message: 'Treinamento devolvido ao Conteudista com o parecer técnico registrado!',
    };
  }

  async finalizarEPublicarTreinamento(treinamentoId: number, usuarioId: number) {
    const curso = await this.prisma.treinamento.findUnique({
      where: { id: Number(treinamentoId) },
      include: { publicos: true },
    });

    if (!curso) throw new NotFoundException('Treinamento não localizado para fechamento.');

    let colunaDestino = await this.prisma.kanbanColuna.findFirst({
      where: { ordem: 3 },
      orderBy: { id: 'asc' },
    });

    if (!colunaDestino) {
      colunaDestino = await this.prisma.kanbanColuna.findFirst({
        where: { titulo: { contains: 'Publicado', mode: 'insensitive' } },
        orderBy: { id: 'asc' },
      });
    }

    if (!colunaDestino) {
      colunaDestino = await this.prisma.kanbanColuna.create({
        data: { usuario_id: Number(usuarioId), titulo: '🚀 Cursos Publicados', ordem: 3, cor: '#10b981' },
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const cursoAtualizado = await tx.treinamento.update({
        where: { id: Number(treinamentoId) },
        data: {
          ativo: true,
          status_homologacao: 'PUBLICADO',
          homologado_por_id: Number(usuarioId),
          homologado_em: new Date(),
          parecer_curadoria: null,
        },
      });

      const cardExistente = await tx.kanbanCard.findFirst({
        where: { treinamento_id: cursoAtualizado.id },
        orderBy: { id: 'desc' },
      });

      const maiorOrdemCard = await tx.kanbanCard.aggregate({
        where: { coluna_id: colunaDestino.id },
        _max: { ordem: true },
      });
      const proximaOrdem = (maiorOrdemCard._max.ordem || 0) + 1;

      const cardFinal = cardExistente
        ? await tx.kanbanCard.update({
          where: { id: cardExistente.id },
          data: {
            coluna_id: colunaDestino.id,
            titulo: cursoAtualizado.titulo,
            descricao: cursoAtualizado.descricao || cardExistente.descricao,
            ordem: proximaOrdem,
          },
        })
        : await tx.kanbanCard.create({
          data: {
            coluna_id: colunaDestino.id,
            treinamento_id: cursoAtualizado.id,
            titulo: cursoAtualizado.titulo,
            descricao: cursoAtualizado.descricao || 'Curso regulamentar publicado via Fábrica de Conteúdos.',
            ordem: proximaOrdem,
          },
        });

      for (const regra of curso.publicos) {
        const queryFiltroUser: any = { ativo: true };
        const refIdBigInt = BigInt(regra.referencia_id);

        if (regra.tipo === 'EMPRESA') queryFiltroUser.empresa_id = refIdBigInt;
        if (regra.tipo === 'UNIDADE') queryFiltroUser.unidade_id = refIdBigInt;
        if (regra.tipo === 'DEPARTAMENTO') queryFiltroUser.departamento_id = refIdBigInt;
        if (regra.tipo === 'CARGO') queryFiltroUser.cargo_id = refIdBigInt;
        if (regra.tipo === 'USUARIO') queryFiltroUser.id = Number(regra.referencia_id);

        const usuariosAfetados = await tx.user.findMany({
          where: queryFiltroUser,
          select: { id: true },
        });

        for (const usuario of usuariosAfetados) {
          await tx.matricula.upsert({
            where: {
              usuario_id_treinamento_id: {
                usuario_id: usuario.id,
                treinamento_id: cursoAtualizado.id,
              },
            },
            update: {},
            create: {
              usuario_id: usuario.id,
              treinamento_id: cursoAtualizado.id,
              status: 'EM_ANDAMENTO',
              progresso: 0,
            },
          });
        }
      }

      if (curso.criado_por_id) {
        await tx.notification.create({
          data: {
            usuario_id: curso.criado_por_id,
            titulo: `Curso homologado e publicado! 🚀`,
            mensagem: `O treinamento "${curso.titulo}" foi aprovado pela Curadoria e já está disponível no portal.`,
          },
        });
      }

      return {
        success: true,
        treinamentoId: cursoAtualizado.id,
        cardId: cardFinal.id,
        message: 'Treinamento homologado, publicado no portal, movido no Kanban e matrículas geradas em lote!',
      };
    });
  }

  async suspenderTreinamentoPublicado(treinamentoId: number, motivo: string, usuarioId: number) {
    if (!motivo || motivo.trim().length < 5) {
      throw new BadRequestException('Informe um motivo claro (mínimo 5 caracteres) para suspender este treinamento.');
    }

    const curso = await this.prisma.treinamento.findUnique({
      where: { id: Number(treinamentoId) },
    });

    if (!curso) {
      throw new NotFoundException('Treinamento não localizado para suspensão.');
    }

    if (!curso.ativo && curso.status_homologacao !== 'PUBLICADO') {
      throw new BadRequestException('Apenas treinamentos publicados podem ser suspensos.');
    }

    let colunaSuspenso = await this.prisma.kanbanColuna.findFirst({
      where: { ordem: 1 },
      orderBy: { id: 'asc' },
    });

    if (!colunaSuspenso) {
      colunaSuspenso = await this.prisma.kanbanColuna.create({
        data: {
          usuario_id: Number(usuarioId),
          titulo: '🛑 Suspensos / Revisão',
          ordem: 1,
          cor: '#ef4444',
        },
      });
    }

    const cursoSuspenso = await this.prisma.treinamento.update({
      where: { id: curso.id },
      data: {
        ativo: false,
        status_homologacao: 'SUSPENSO',
        parecer_curadoria: `[SUSPENSO PELO MASTER]: ${motivo.trim()}`,
      },
    });

    await this.moverOuCriarCardKanban(cursoSuspenso, colunaSuspenso.id);

    if (curso.criado_por_id) {
      await this.prisma.notification.create({
        data: {
          usuario_id: curso.criado_por_id,
          titulo: `Treinamento suspenso: ${curso.titulo}`,
          mensagem: `A governança (MASTER) suspendeu a publicação deste curso: "${motivo.trim()}"`,
          lida: false,
        },
      });
    }

    return {
      success: true,
      treinamentoId: curso.id,
      status: 'SUSPENSO',
      message: `Treinamento "${curso.titulo}" suspenso com sucesso e retirado do portal dos colaboradores!`,
    };
  }

  async obterMetricasPainel() {
    const totalTreinamentos = await this.prisma.treinamento.count({ where: { ativo: true } });
    const totalUsuarios = await this.prisma.user.count();

    const matriculasConcluidas = await this.prisma.matricula.count({ where: { status: 'CONCLUIDO' } });
    const matriculasEmAndamento = await this.prisma.matricula.count({ where: { status: 'EM_ANDAMENTO' } });
    const matriculasReprovadas = await this.prisma.matricula.count({ where: { status: 'REPROVADO' } });

    const rankingsCursos = await this.prisma.treinamento.findMany({
      where: { ativo: true },
      select: {
        titulo: true,
        _count: { select: { matriculas: true } },
      },
      orderBy: { matriculas: { _count: 'desc' } },
      take: 5,
    });

    const totalMatriculasValidas = matriculasConcluidas + matriculasEmAndamento + matriculasReprovadas;

    return {
      cards: {
        totalTreinamentos,
        totalUsuarios,
        taxaConformidadeGeral: totalMatriculasValidas > 0 ? Math.round((matriculasConcluidas / totalMatriculasValidas) * 100) : 0,
      },
      graficoPizza: {
        dados: [matriculasConcluidas, matriculasEmAndamento, matriculasReprovadas],
        labels: ['Concluintes', 'Em Andamento', 'Reprovados'],
      },
      graficoBarras: {
        labels: rankingsCursos.map((c) => c.titulo),
        dados: rankingsCursos.map((c) => c._count.matriculas),
      },
    };
  }

  async obterMetricasAnaliticas() {
    const totalTreinamentos = await this.prisma.treinamento.count({ where: { ativo: true } });
    const totalUsuarios = await this.prisma.user.count();

    const matriculasConcluidas = await this.prisma.matricula.count({ where: { status: 'CONCLUIDO' } });
    const matriculasEmAndamento = await this.prisma.matricula.count({ where: { status: 'EM_ANDAMENTO' } });
    const matriculasReprovadas = await this.prisma.matricula.count({ where: { status: 'REPROVADO' } });

    const rankingsCursos = await this.prisma.treinamento.findMany({
      where: { ativo: true },
      select: {
        titulo: true,
        _count: { select: { matriculas: true } },
      },
      orderBy: { matriculas: { _count: 'desc' } },
      take: 5,
    });

    const matriculasAnoCorrente = await this.prisma.matricula.findMany({
      select: { iniciado_em: true },
    });

    const contagemPorMes = Array(12).fill(0);

    matriculasAnoCorrente.forEach((mat) => {
      if (mat.iniciado_em) {
        const mes = new Date(mat.iniciado_em).getMonth();
        if (mes >= 0 && mes <= 11) {
          contagemPorMes[mes]++;
        }
      }
    });

    const dadosHistoricoAcumulado = Array(12).fill(0);
    let acumuladorMatriculas = 0;

    const mesAtualDoSistema = new Date().getMonth();

    for (let m = 0; m < 12; m++) {
      acumuladorMatriculas += contagemPorMes[m];

      if (m <= mesAtualDoSistema) {
        dadosHistoricoAcumulado[m] = acumuladorMatriculas;
      } else {
        dadosHistoricoAcumulado[m] = null;
      }
    }

    const todasMatriculas = (await this.prisma.matricula.findMany({
      include: { user: true },
    })) as any[];

    const hospitaisFuabc = [
      { id: 2000000000000001, nome: 'Hospital Mário Covas (PS)', concluidos: 0, total: 0 },
      { id: 2000000000000002, nome: 'CHM Santo André (UTI)', concluidos: 0, total: 0 },
      { id: 2000000000000099, nome: 'Fundação ABC - Ambulatório', concluidos: 0, total: 0 },
    ];

    todasMatriculas.forEach((mat) => {
      const funcionario = mat.user;
      if (funcionario) {
        const unidadeId = funcionario.unidade_id;
        if (unidadeId) {
          const hospital = hospitaisFuabc.find((h) => h.id === Number(unidadeId));
          if (hospital) {
            hospital.total++;
            if (mat.status === 'CONCLUIDO' && Number(mat.progresso) === 100) {
              hospital.concluidos++;
            }
          }
        }
      }
    });

    const valoresConformidade = hospitaisFuabc.map((h) => (h.total > 0 ? Math.round((h.concluidos / h.total) * 100) : 0));
    const totalMatriculasGerais = matriculasConcluidas + matriculasEmAndamento + matriculasReprovadas;
    const taxaConformidadeGeral = totalMatriculasGerais > 0 ? Math.round((matriculasConcluidas / totalMatriculasGerais) * 100) : 0;

    return {
      cards: { totalTreinamentos, totalUsuarios, taxaConformidadeGeral: `${taxaConformidadeGeral}%` },
      graficoPizza: {
        dados: [matriculasConcluidas, matriculasEmAndamento, matriculasReprovadas],
        labels: ['Concluídos', 'Em Andamento', 'Reprovados'],
      },
      graficoBarras: { labels: rankingsCursos.map((c) => c.titulo), dados: rankingsCursos.map((c) => c._count.matriculas) },
      graficoLinhaMatriculas: dadosHistoricoAcumulado,
      graficoBarrasUnidades: {
        labels: hospitaisFuabc.map((h) => h.nome),
        valores: valoresConformidade,
      },
    };
  }

  async obterDadosGamificacao(usuarioId: number) {
    const rankingGeral = await this.prisma.user.findMany({
      select: { id: true, name: true },
      take: 5,
    });

    const rankingFormatado = await Promise.all(
      rankingGeral.map(async (u) => {
        const contagemRespostas = await this.prisma.quizResponse.count({ where: { usuario_id: u.id } });
        return {
          nome: u.name || 'Usuário Sem Nome',
          pontuacao: contagemRespostas * 10,
          isMe: u.id === usuarioId,
        };
      }),
    );

    rankingFormatado.sort((a, b) => b.pontuacao - a.pontuacao);
    const totalSuasRespostas = await this.prisma.quizResponse.count({ where: { usuario_id: usuarioId } });
    const suasMatriculas = await this.prisma.matricula.findMany({ where: { usuario_id: usuarioId } });

    const medalhas = [
      { id: 'ouro', titulo: 'Gênio da Conformidade', desc: 'Participou e respondeu avaliações com sucesso', icone: 'workspace_premium', cor: '#ffd700', conquistada: totalSuasRespostas >= 5 },
      { id: 'prata', titulo: 'Aprovado de Primeira', desc: 'Respondeu ao seu primeiro quiz no AVA Fuabc', icone: 'military_tech', cor: '#c0c0c0', conquistada: totalSuasRespostas > 0 },
      { id: 'bronze', titulo: 'Primeiro Passo', desc: 'Concluiu o primeiro curso na plataforma', icone: 'emoji_events', cor: '#cd7f32', conquistada: suasMatriculas.some((m) => m.progresso === 100) },
    ];

    return { ranking: rankingFormatado, medalhas };
  }

  async obterConteudoCurso(id: number, usuarioId?: number) {
    const curso = await this.prisma.treinamento.findUnique({
      where: { id: id },
      include: {
        modulos: {
          orderBy: { ordem: 'asc' },
          include: {
            aulas: {
              orderBy: { ordem: 'asc' },
              include: {
                materiais: {
                  include: usuarioId
                    ? {
                      leituras: {
                        where: { usuario_id: usuarioId },
                        select: { id: true, lido_em: true },
                      },
                    }
                    : undefined,
                },
              },
            },
          },
        },
      },
    });

    if (!curso) return null;

    return {
      ...curso,
      modulos: curso.modulos.map((mod: any) => ({
        ...mod,
        aulas: mod.aulas.map((aula: any) => ({
          ...aula,
          materiais: (aula.materiais || []).map((mat: any) => {
            const leitura = mat.leituras?.[0] || null;
            const { leituras, ...dadosMat } = mat;
            return {
              ...dadosMat,
              lido: !!leitura,
              lido_em: leitura?.lido_em || null,
            };
          }),
        })),
      })),
    };
  }
}
