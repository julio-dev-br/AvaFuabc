import { Module } from '@nestjs/common';
import { TrilhaController } from './trilha.controller';
import { TrilhaService } from './trilha.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [TrilhaController],
  providers: [TrilhaService, PrismaService],
  exports: [TrilhaService],
})
export class TrilhaModule {}
