import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { CurrentUser } from '../auth/current-user.decorator';
import { PesquisaReacaoService } from './pesquisa-reacao.service';
import { ResponderPesquisaDto } from './dto/responder-pesquisa.dto';


@Controller('pesquisa-reacao')
@UseGuards(AuthGuard)
export class PesquisaReacaoController {
  constructor(private readonly pesquisaReacaoService: PesquisaReacaoService) {}

  @Post('responder')
  async responder(@CurrentUser() user: any, @Body() body: ResponderPesquisaDto) {
    return this.pesquisaReacaoService.responderPesquisa(Number(user.id), body);
  }

  @Get('minha/:treinamentoId')
  async obterMinha(@CurrentUser() user: any, @Param('treinamentoId') treinamentoId: string) {
    return this.pesquisaReacaoService.obterMinhaPesquisa(Number(user.id), Number(treinamentoId));
  }

  @Get('admin/relatorio')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN, Role.MANAGER)
  async obterRelatorioAdmin(@Query('treinamentoId') treinamentoId?: string) {
    return this.pesquisaReacaoService.obterRelatorioConsolidado(
      treinamentoId ? Number(treinamentoId) : undefined,
    );
  }
}
