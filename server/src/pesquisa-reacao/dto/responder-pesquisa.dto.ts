import { IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ResponderPesquisaDto {
  @Type(() => Number)
  @IsInt({ message: 'Identificador do treinamento inválido.' })
  treinamentoId!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  nota_material_didatico!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  nota_carga_horaria!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  nota_tema_motivador!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  nota_novos_conhecimentos!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  nota_riqueza_informacoes!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  nota_aplicabilidade_pratica!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  nota_crescimento_profissional!: number;

  @IsOptional()
  @IsString()
  sugestoes_melhorias?: string;
}
