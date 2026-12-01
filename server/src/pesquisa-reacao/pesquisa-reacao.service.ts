import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface ResponderPesquisaDto {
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

@Injectable()
export class PesquisaReacaoService {
  constructor(private readonly prisma: PrismaService) {}

  private validarNota(valor: any, nomeCampo: string): number {
    const n = Number(valor);
    if (!Number.isInteger(n) || n < 0 || n > 5) {
      throw new BadRequestException(`A nota de "${nomeCampo}" deve ser um número inteiro entre 0 e 5.`);
    }
    return n;
  }

  async responderPesquisa(usuarioId: number, dto: ResponderPesquisaDto) {
    const treinamentoId = Number(dto.treinamentoId);
    if (!treinamentoId) {
      throw new BadRequestException('Identificador do treinamento não informado.');
    }

    const curso = await this.prisma.treinamento.findUnique({
      where: { id: treinamentoId },
      select: { id: true, titulo: true },
    });

    if (!curso) {
      throw new NotFoundException('Treinamento não localizado.');
    }

    const n1 = this.validarNota(dto.nota_material_didatico, 'Material Didático');
    const n2 = this.validarNota(dto.nota_carga_horaria, 'Carga Horária');
    const n3 = this.validarNota(dto.nota_tema_motivador, 'Tema Motivador');
    const n4 = this.validarNota(dto.nota_novos_conhecimentos, 'Novos Conhecimentos');
    const n5 = this.validarNota(dto.nota_riqueza_informacoes, 'Riqueza das Informações');
    const n6 = this.validarNota(dto.nota_aplicabilidade_pratica, 'Aplicabilidade Prática');
    const n7 = this.validarNota(dto.nota_crescimento_profissional, 'Crescimento Profissional');

    const mediaGeral = Number(((n1 + n2 + n3 + n4 + n5 + n6 + n7) / 7).toFixed(2));

    const matricula = await this.prisma.matricula.findUnique({
      where: {
        usuario_id_treinamento_id: {
          usuario_id: Number(usuarioId),
          treinamento_id: treinamentoId,
        },
      },
      select: { id: true },
    });

    const registro = await this.prisma.pesquisaReacao.upsert({
      where: {
        usuario_id_treinamento_id: {
          usuario_id: Number(usuarioId),
          treinamento_id: treinamentoId,
        },
      },
      update: {
        matricula_id: matricula?.id ?? null,
        nota_material_didatico: n1,
        nota_carga_horaria: n2,
        nota_tema_motivador: n3,
        nota_novos_conhecimentos: n4,
        nota_riqueza_informacoes: n5,
        nota_aplicabilidade_pratica: n6,
        nota_crescimento_profissional: n7,
        sugestoes_melhorias: dto.sugestoes_melhorias?.trim() || null,
        media_geral: mediaGeral,
      },
      create: {
        usuario_id: Number(usuarioId),
        treinamento_id: treinamentoId,
        matricula_id: matricula?.id ?? null,
        nota_material_didatico: n1,
        nota_carga_horaria: n2,
        nota_tema_motivador: n3,
        nota_novos_conhecimentos: n4,
        nota_riqueza_informacoes: n5,
        nota_aplicabilidade_pratica: n6,
        nota_crescimento_profissional: n7,
        sugestoes_melhorias: dto.sugestoes_melhorias?.trim() || null,
        media_geral: mediaGeral,
      },
    });

    return {
      success: true,
      message: 'Obrigado! Sua avaliação de reação foi registrada com sucesso.',
      pesquisa: registro,
    };
  }

  async obterMinhaPesquisa(usuarioId: number, treinamentoId: number) {
    const pesquisa = await this.prisma.pesquisaReacao.findUnique({
      where: {
        usuario_id_treinamento_id: {
          usuario_id: Number(usuarioId),
          treinamento_id: Number(treinamentoId),
        },
      },
    });

    return {
      respondida: !!pesquisa,
      pesquisa: pesquisa || null,
    };
  }

  async obterRelatorioConsolidado(treinamentoId?: number) {
    const filtro: any = {};
    if (treinamentoId) {
      filtro.treinamento_id = Number(treinamentoId);
    }

    const respostas = await this.prisma.pesquisaReacao.findMany({
      where: filtro,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            matricula: true,
            empresa_nome: true,
            cargo_nome: true,
          },
        },
        treinamento: {
          select: {
            id: true,
            titulo: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    const totalRespostas = respostas.length;

    if (totalRespostas === 0) {
      return {
        totalRespostas: 0,
        mediaGeral: 0,
        mediasPorCriterio: {
          materialDidatico: 0,
          cargaHoraria: 0,
          temaMotivador: 0,
          novosConhecimentos: 0,
          riquezaInformacoes: 0,
          aplicabilidadePratica: 0,
          crescimentoProfissional: 0,
        },
        porTreinamento: [],
        feedbacks: [],
      };
    }

    const calcMedia = (campo: keyof typeof respostas[0]) =>
      Number((respostas.reduce((acc, r) => acc + Number(r[campo] || 0), 0) / totalRespostas).toFixed(2));

    const mediasPorCriterio = {
      materialDidatico: calcMedia('nota_material_didatico'),
      cargaHoraria: calcMedia('nota_carga_horaria'),
      temaMotivador: calcMedia('nota_tema_motivador'),
      novosConhecimentos: calcMedia('nota_novos_conhecimentos'),
      riquezaInformacoes: calcMedia('nota_riqueza_informacoes'),
      aplicabilidadePratica: calcMedia('nota_aplicabilidade_pratica'),
      crescimentoProfissional: calcMedia('nota_crescimento_profissional'),
    };

    const mediaGeral = Number(
      (respostas.reduce((acc, r) => acc + Number(r.media_geral || 0), 0) / totalRespostas).toFixed(2),
    );

    const mapaCursos = new Map<number, { treinamentoId: number; titulo: string; soma: number; total: number }>();
    respostas.forEach((r) => {
      const atual = mapaCursos.get(r.treinamento_id) || {
        treinamentoId: r.treinamento_id,
        titulo: r.treinamento?.titulo || `Curso #${r.treinamento_id}`,
        soma: 0,
        total: 0,
      };
      atual.soma += Number(r.media_geral || 0);
      atual.total += 1;
      mapaCursos.set(r.treinamento_id, atual);
    });

    const porTreinamento = Array.from(mapaCursos.values())
      .map((item) => ({
        treinamentoId: item.treinamentoId,
        titulo: item.titulo,
        totalAvaliacoes: item.total,
        mediaGeral: Number((item.soma / item.total).toFixed(2)),
      }))
      .sort((a, b) => b.mediaGeral - a.mediaGeral);

    const feedbacks = respostas.map((r) => ({
      id: r.id,
      treinamentoId: r.treinamento_id,
      treinamentoTitulo: r.treinamento?.titulo || '',
      colaboradorNome: r.user?.name || 'Colaborador',
      colaboradorMatricula: r.user?.matricula || '-',
      colaboradorCargo: r.user?.cargo_nome || '-',
      colaboradorUnidade: r.user?.empresa_nome || '-',
      mediaGeral: r.media_geral,
      notas: {
        materialDidatico: r.nota_material_didatico,
        cargaHoraria: r.nota_carga_horaria,
        temaMotivador: r.nota_tema_motivador,
        novosConhecimentos: r.nota_novos_conhecimentos,
        riquezaInformacoes: r.nota_riqueza_informacoes,
        aplicabilidadePratica: r.nota_aplicabilidade_pratica,
        crescimentoProfissional: r.nota_crescimento_profissional,
      },
      sugestoesMelhorias: r.sugestoes_melhorias || '',
      respondidoEm: r.created_at,
    }));

    return {
      totalRespostas,
      mediaGeral,
      mediasPorCriterio,
      porTreinamento,
      feedbacks,
    };
  }
}
