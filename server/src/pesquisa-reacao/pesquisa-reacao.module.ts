import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { PesquisaReacaoController } from './pesquisa-reacao.controller';
import { PesquisaReacaoService } from './pesquisa-reacao.service';

@Module({
  controllers: [PesquisaReacaoController],
  providers: [
    PesquisaReacaoService,
    PrismaService,
    JwtService,
  ],
  exports: [PesquisaReacaoService],
})
export class PesquisaReacaoModule {}
