import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'cargaHoraria',
  standalone: true,
})
export class CargaHorariaPipe implements PipeTransform {
  transform(horasDecimais?: number | string | null): string {
    const valor = Number(String(horasDecimais ?? '').replace(',', '.'));
    if (!Number.isFinite(valor) || valor <= 0) {
      return '0min';
    }

    const totalMinutos = Math.round(valor * 60);
    const horas = Math.floor(totalMinutos / 60);
    const minutos = totalMinutos % 60;

    if (horas === 0) {
      return `${minutos}min`;
    }

    if (minutos === 0) {
      return `${horas}h`;
    }

    return `${horas}h${String(minutos).padStart(2, '0')}`;
  }
}
