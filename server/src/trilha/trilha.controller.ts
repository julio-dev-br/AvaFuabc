import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { CurrentUser } from '../auth/current-user.decorator';
import { TrilhaService } from './trilha.service';

@Controller('trilhas')
@UseGuards(AuthGuard)
export class TrilhaController {
  constructor(private readonly trilhaService: TrilhaService) {}

  @Get('minhas')
  async listarMinhas(@CurrentUser() user: any) {
    return this.trilhaService.listarMinhasTrilhas(user);
  }

  @Get('admin')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN, Role.MANAGER)
  async listarAdmin() {
    return this.trilhaService.listarTodasAdmin();
  }

  @Post('admin')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN)
  async criar(@Body() body: { titulo: string; descricao?: string; obrigatoria?: boolean }) {
    return this.trilhaService.criarTrilha(body);
  }

  @Patch('admin/:id')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN)
  async atualizar(
    @Param('id') id: string,
    @Body() body: { titulo?: string; descricao?: string; obrigatoria?: boolean; ativo?: boolean },
  ) {
    return this.trilhaService.atualizarTrilha(Number(id), body);
  }

  @Delete('admin/:id')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN)
  async excluir(@Param('id') id: string) {
    return this.trilhaService.excluirTrilha(Number(id));
  }

  @Post('admin/:id/treinamentos')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN)
  async adicionarTreinamento(
    @Param('id') id: string,
    @Body() body: { treinamentoId: number; ordem?: number },
  ) {
    return this.trilhaService.adicionarTreinamentoNaTrilha(Number(id), Number(body.treinamentoId), body.ordem);
  }

  @Delete('admin/:id/treinamentos/:treinamentoId')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN)
  async removerTreinamento(@Param('id') id: string, @Param('treinamentoId') treinamentoId: string) {
    return this.trilhaService.removerTreinamentoDaTrilha(Number(id), Number(treinamentoId));
  }

  @Post('admin/:id/publicos')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN)
  async vincularPublico(
    @Param('id') id: string,
    @Body()
    body: {
      tipo: 'EMPRESA' | 'CARGO' | 'EMPRESA_CARGO' | 'USUARIO';
      empresaId?: string | number | null;
      cargoId?: string | number | null;
      usuarioId?: number | null;
      descricaoRef?: string;
    },
  ) {
    return this.trilhaService.vincularPublicoTrilha(Number(id), body);
  }

  @Delete('admin/publicos/:publicoId')
  @UseGuards(RolesGuard)
  @Roles(Role.MASTER, Role.CURADOR, Role.CONTEUDISTA, Role.ADMIN)
  async removerPublico(@Param('publicoId') publicoId: string) {
    return this.trilhaService.removerPublicoTrilha(Number(publicoId));
  }
}
