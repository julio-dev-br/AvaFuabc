import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

export interface ProtheusEmployeeItem {
  companyCode: string;
  companyDescription: string;
  employeeRegistration: string;
  employeeName: string;
  functionCode: string;
  admissionDate: string;
  functionDescription: string;
  costCenter: string;
  costCenterDescription: string;
  mail: string;
}

@Injectable()
export class ProtheusService {
  private readonly logger = new Logger(ProtheusService.name);
  private tokenCache: string | null = null;
  private tokenExpiraEm = 0;

  constructor(private readonly httpService: HttpService) {}

  private montarHostProtheus(): string {
    const subdominio = 'fundacaodo170819.protheus';
    const dominio = 'cloudtotvs.com.br';
    const porta = '4050';
    return `https://${subdominio}.${dominio}:${porta}`;
  }

  private async obterTokenProtheus(forcarRenovacao = false): Promise<string> {
    if (!forcarRenovacao && this.tokenCache && Date.now() < this.tokenExpiraEm) {
      return this.tokenCache;
    }

    const authUrl = `${this.montarHostProtheus()}/app/api/oauth2/v1/token?grant_type=password`;
    const username = process.env.PROTHEUS_USERNAME?.trim();
    const password = process.env.PROTHEUS_PASSWORD?.trim();

    if (!username || !password) {
      throw new InternalServerErrorException(
        'Credenciais de integração do Protheus não configuradas no ambiente.',
      );
    }

    const { data } = await firstValueFrom(
      this.httpService.post<{ access_token: string; expires_in?: number }>(
        authUrl,
        {},
        {
          headers: {
            username,
            password,
          },
        },
      ),
    );

    if (!data?.access_token) {
      throw new InternalServerErrorException(
        'O Protheus não retornou um access_token válido.',
      );
    }

    const validadeSegundos = Math.max(60, Number(data.expires_in ?? 3600) - 60);
    this.tokenCache = data.access_token;
    this.tokenExpiraEm = Date.now() + validadeSegundos * 1000;

    return this.tokenCache;
  }

  private async consultarCpfComToken(cpfLimpo: string, forcarRenovacao = false) {
    const urlProtheus = `${this.montarHostProtheus()}/app/poadmin/api/v1/getEmployeeByCpf/${cpfLimpo}`;
    const token = await this.obterTokenProtheus(forcarRenovacao);

    this.logger.log(`Consultando CPF no Protheus: ${urlProtheus}`);

    return firstValueFrom(
      this.httpService.get<{ items: ProtheusEmployeeItem[] }>(urlProtheus, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
    );
  }

  async buscarColaboradorPorCpf(cpf: string) {
    const cpfLimpo = cpf.replace(/\D/g, '');

    if (cpfLimpo.length !== 11) {
      throw new BadRequestException('O CPF informado deve conter exatamente 11 dígitos numéricos.');
    }

    try {
      let resposta;
      try {
        resposta = await this.consultarCpfComToken(cpfLimpo, false);
      } catch (err: any) {
        if (err?.response?.status === 401) {
          this.tokenCache = null;
          this.tokenExpiraEm = 0;
          resposta = await this.consultarCpfComToken(cpfLimpo, true);
        } else {
          throw err;
        }
      }

      const data = resposta?.data;
      if (!data || !data.items || data.items.length === 0) {
        throw new BadRequestException('CPF não localizado na base ativa de colaboradores do Protheus.');
      }

      const colaborador = data.items[0];

      return {
        cpf: cpfLimpo,
        matricula: colaborador.employeeRegistration,
        nome: this.formatarTitleCase(colaborador.employeeName),
        email: colaborador.mail ? colaborador.mail.toLowerCase().trim() : '',
        data_admissao: colaborador.admissionDate,
        empresa_id: colaborador.companyCode,
        empresa_nome: this.formatarTitleCase(colaborador.companyDescription),
        cargo_id: colaborador.functionCode,
        cargo_nome: this.formatarTitleCase(colaborador.functionDescription),
        departamento_id: colaborador.costCenter,
        departamento_nome: colaborador.costCenterDescription,
      };
    } catch (error: any) {
      if (error instanceof BadRequestException || error instanceof InternalServerErrorException) {
        throw error;
      }

      this.logger.error(
        `Falha na consulta ao Protheus para o CPF ${cpfLimpo}: ${error?.message || error}`,
        error?.response?.data || '',
      );

      throw new InternalServerErrorException(
        'Não foi possível consultar a base do RH no momento. Tente novamente em instantes.',
      );
    }
  }

  private formatarTitleCase(texto: string): string {
    if (!texto) return '';
    return texto
      .toLowerCase()
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
}
