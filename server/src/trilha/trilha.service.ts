import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TrilhaService {
  constructor(private readonly prisma: PrismaService) { }

  async listarTodasAdmin() {
    const trilhas = await this.prisma.trilha.findMany({
      orderBy: { id: 'desc' },
      include: {
        treinamentos: {
          orderBy: { ordem: 'asc' },
          include: {
            treinamento: {
              select: {
                id: true,
                titulo: true,
                carga_horaria: true,
                ativo: true,
                status_homologacao: true,
              },
            },
          },
        },
        publicos: true,
      },
    });

    return trilhas.map((t) => ({
      ...t,
      publicos: t.publicos.map((p) => ({
        ...p,
        empresa_id: p.empresa_id ? p.empresa_id.toString() : null,
        cargo_id: p.cargo_id ? p.cargo_id.toString() : null,
      })),
    }));
  }

  async listarMinhasTrilhas(user: any) {
    const userId = Number(user?.id);
    if (!userId || isNaN(userId)) return [];

    const usuarioDb = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, empresa_id: true, cargo_id: true },
    });

    const empresaId = usuarioDb?.empresa_id ?? null;
    const cargoId = usuarioDb?.cargo_id ?? null;

    const condicoesPublico: any[] = [{ tipo: 'USUARIO', usuario_id: userId }];
    if (empresaId && cargoId) {
      condicoesPublico.push({ tipo: 'EMPRESA_CARGO', empresa_id: empresaId, cargo_id: cargoId });
    }
    if (empresaId) {
      condicoesPublico.push({ tipo: 'EMPRESA', empresa_id: empresaId });
    }
    if (cargoId) {
      condicoesPublico.push({ tipo: 'CARGO', cargo_id: cargoId });
    }

    const trilhas = await this.prisma.trilha.findMany({
      where: {
        ativo: true,
        OR: [
          { publicos: { none: {} } },
          { publicos: { some: { OR: condicoesPublico } } },
        ],
      },
      orderBy: { id: 'asc' },
      include: {
        treinamentos: {
          orderBy: { ordem: 'asc' },
          include: {
            treinamento: {
              include: {
                matriculas: { where: { usuario_id: userId } },
              },
            },
          },
        },
      },
    });

    return trilhas
      .map((t) => {
        const cursosAtivos = t.treinamentos.filter((tt) => tt.treinamento?.ativo);
        const totalCursos = cursosAtivos.length;
        const concluidos = cursosAtivos.filter((tt) => {
          const mat = tt.treinamento.matriculas?.[0];
          return mat && (mat.status === 'CONCLUIDO' || Number(mat.progresso) >= 100);
        }).length;

        const progressoTrilha = totalCursos > 0 ? Math.round((concluidos / totalCursos) * 100) : 0;

        return {
          id: t.id,
          titulo: t.titulo,
          descricao: t.descricao,
          obrigatoria: t.obrigatoria,
          progressoTrilha,
          totalCursos,
          concluidos,
          etapas: cursosAtivos.map((tt) => {
            const mat = tt.treinamento.matriculas?.[0];
            return {
              ordem: tt.ordem,
              treinamentoId: tt.treinamento.id,
              titulo: tt.treinamento.titulo,
              carga_horaria: tt.treinamento.carga_horaria,
              progresso: Number(mat?.progresso || 0),
              status: mat?.status || 'PENDENTE',
            };
          }),
        };
      })
      .filter((t) => t.totalCursos > 0);
  }

  async criarTrilha(dto: { titulo: string; descricao?: string; obrigatoria?: boolean }) {
    if (!dto.titulo?.trim()) {
      throw new BadRequestException('Informe o título da trilha de aprendizagem.');
    }

    return this.prisma.trilha.create({
      data: {
        titulo: dto.titulo.trim(),
        descricao: dto.descricao?.trim() || null,
        obrigatoria: dto.obrigatoria !== undefined ? Boolean(dto.obrigatoria) : true,
        ativo: false,
      },
    });
  }

  async atualizarTrilha(id: number, dto: { titulo?: string; descricao?: string; obrigatoria?: boolean; ativo?: boolean }) {
    const trilhaId = Number(id);

    if (dto.ativo === true) {
      const qtdCursos = await this.prisma.trilhaTreinamento.count({
        where: { trilha_id: trilhaId, treinamento: { ativo: true } },
      });
      if (qtdCursos === 0) {
        throw new BadRequestException('Adicione pelo menos 1 treinamento publicado antes de publicar esta trilha.');
      }
    }

    const atualizada = await this.prisma.trilha.update({
      where: { id: trilhaId },
      data: {
        ...(dto.titulo !== undefined ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.descricao !== undefined ? { descricao: dto.descricao?.trim() || null } : {}),
        ...(dto.obrigatoria !== undefined ? { obrigatoria: Boolean(dto.obrigatoria) } : {}),
        ...(dto.ativo !== undefined ? { ativo: Boolean(dto.ativo) } : {}),
      },
    });

    if (dto.ativo === true) {
      await this.sincronizarMatriculasDaTrilha(trilhaId);
    }

    return atualizada;
  }

  async excluirTrilha(id: number) {
    await this.prisma.trilha.delete({ where: { id: Number(id) } });
    return { success: true, message: 'Trilha removida com sucesso.' };
  }

  async adicionarTreinamentoNaTrilha(trilhaId: number, treinamentoId: number, ordem?: number) {
    const trilha = await this.prisma.trilha.findUnique({ where: { id: Number(trilhaId) } });
    if (!trilha) throw new NotFoundException('Trilha não localizada.');

    const treinamento = await this.prisma.treinamento.findUnique({
      where: { id: Number(treinamentoId) },
      select: { id: true, titulo: true, ativo: true, status_homologacao: true },
    });

    if (!treinamento) {
      throw new NotFoundException('Treinamento não localizado.');
    }

    if (!treinamento.ativo || treinamento.status_homologacao !== 'PUBLICADO') {
      throw new BadRequestException(
        `O treinamento "${treinamento.titulo}" ainda não está publicado e não pode ser adicionado a uma trilha.`,
      );
    }

    const maiorOrdem = await this.prisma.trilhaTreinamento.aggregate({
      where: { trilha_id: Number(trilhaId) },
      _max: { ordem: true },
    });
    const proximaOrdem = ordem ?? (maiorOrdem._max.ordem || 0) + 1;

    const item = await this.prisma.trilhaTreinamento.upsert({
      where: {
        trilha_id_treinamento_id: {
          trilha_id: Number(trilhaId),
          treinamento_id: Number(treinamentoId),
        },
      },
      update: { ordem: Number(proximaOrdem) },
      create: {
        trilha_id: Number(trilhaId),
        treinamento_id: Number(treinamentoId),
        ordem: Number(proximaOrdem),
      },
    });

    await this.sincronizarMatriculasDaTrilha(Number(trilhaId));
    return item;
  }

  async removerTreinamentoDaTrilha(trilhaId: number, treinamentoId: number) {
    await this.prisma.trilhaTreinamento.deleteMany({
      where: {
        trilha_id: Number(trilhaId),
        treinamento_id: Number(treinamentoId),
      },
    });

    const restantes = await this.prisma.trilhaTreinamento.findMany({
      where: { trilha_id: Number(trilhaId) },
      orderBy: [{ ordem: 'asc' }, { id: 'asc' }],
    });

    for (let i = 0; i < restantes.length; i++) {
      await this.prisma.trilhaTreinamento.update({
        where: { id: restantes[i].id },
        data: { ordem: i + 1 },
      });
    }

    if (restantes.length === 0) {
      await this.prisma.trilha.update({
        where: { id: Number(trilhaId) },
        data: { ativo: false },
      });
    }

    return { success: true };
  }

  async vincularPublicoTrilha(
    trilhaId: number,
    dto: {
      tipo: 'EMPRESA' | 'CARGO' | 'EMPRESA_CARGO' | 'USUARIO';
      empresaId?: string | number | null;
      cargoId?: string | number | null;
      usuarioId?: number | null;
      descricaoRef?: string;
    },
  ) {
    const criado = await this.prisma.trilhaPublico.create({
      data: {
        trilha_id: Number(trilhaId),
        tipo: dto.tipo,
        empresa_id: dto.empresaId ? BigInt(dto.empresaId) : null,
        cargo_id: dto.cargoId ? BigInt(dto.cargoId) : null,
        usuario_id: dto.usuarioId ? Number(dto.usuarioId) : null,
        descricao_ref: dto.descricaoRef || null,
      },
    });

    await this.sincronizarMatriculasDaTrilha(Number(trilhaId));

    return {
      ...criado,
      empresa_id: criado.empresa_id ? criado.empresa_id.toString() : null,
      cargo_id: criado.cargo_id ? criado.cargo_id.toString() : null,
    };
  }

  async removerPublicoTrilha(publicoId: number) {
    await this.prisma.trilhaPublico.delete({ where: { id: Number(publicoId) } });
    return { success: true };
  }

  async sincronizarMatriculasDaTrilha(trilhaId: number) {
    const trilha = await this.prisma.trilha.findUnique({
      where: { id: Number(trilhaId) },
      include: {
        treinamentos: { include: { treinamento: true } },
        publicos: true,
      },
    });

    if (!trilha || !trilha.ativo) return;

    const cursosPublicados = trilha.treinamentos
      .map((tt) => tt.treinamento)
      .filter((c) => c && c.ativo);

    if (cursosPublicados.length === 0) return;

    const filtrosUsuarios: any[] = [];
    for (const p of trilha.publicos) {
      if (p.tipo === 'EMPRESA_CARGO' && p.empresa_id && p.cargo_id) {
        filtrosUsuarios.push({ empresa_id: p.empresa_id, cargo_id: p.cargo_id });
      } else if (p.tipo === 'EMPRESA' && p.empresa_id) {
        filtrosUsuarios.push({ empresa_id: p.empresa_id });
      } else if (p.tipo === 'CARGO' && p.cargo_id) {
        filtrosUsuarios.push({ cargo_id: p.cargo_id });
      } else if (p.tipo === 'USUARIO' && p.usuario_id) {
        filtrosUsuarios.push({ id: p.usuario_id });
      }
    }

    if (filtrosUsuarios.length === 0) return;

    const usuariosAlvo = await this.prisma.user.findMany({
      where: { ativo: true, OR: filtrosUsuarios },
      select: { id: true },
    });

    for (const u of usuariosAlvo) {
      for (const curso of cursosPublicados) {
        await this.prisma.matricula.upsert({
          where: {
            usuario_id_treinamento_id: {
              usuario_id: u.id,
              treinamento_id: curso.id,
            },
          },
          update: {},
          create: {
            usuario_id: u.id,
            treinamento_id: curso.id,
            status: 'EM_ANDAMENTO',
            progresso: 0,
          },
        });
      }
    }
  }
}

