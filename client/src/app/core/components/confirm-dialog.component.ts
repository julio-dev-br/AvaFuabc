import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div style="padding: 24px; text-align: center; max-width: 420px; font-family: 'Inter', sans-serif; background: var(--bg-card); color: var(--text-primary);">
      <!-- Ícone Alerta Corporativo -->
      <div [style.background-color]="data?.exibirInputMotivo ? 'rgba(245, 158, 11, 0.14)' : '#fef2f2'"
        style="width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto;">
        <mat-icon [style.color]="data?.corConfirmar || '#dc2626'"
          style="font-size: 28px; width: 28px; height: 28px;">
          {{ data?.exibirInputMotivo ? 'block' : 'warning_outline' }}
        </mat-icon>
      </div>

      <h2 style="margin: 0 0 8px 0; font-size: 18px; font-weight: 700; color: var(--text-primary); letter-spacing: -0.5px;">
        {{ data.titulo }}
      </h2>
      <p [style.margin-bottom]="data?.exibirInputMotivo ? '14px' : '24px'"
        style="margin-top: 0; font-size: 14px; color: var(--text-secondary); line-height: 1.5;">
        {{ data.mensagem }}
      </p>

      @if (data?.exibirInputMotivo) {
      <div style="margin-bottom: 20px; text-align: left;">
        <textarea
          [(ngModel)]="motivo"
          rows="3"
          [placeholder]="data?.placeholderMotivo || 'Informe o motivo (mínimo 5 caracteres)...'"
          style="width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--bg-subtle); color: var(--text-primary); font-family: inherit; font-size: 13px; line-height: 1.45; resize: vertical; outline: none;">
        </textarea>
      </div>
      }

      <div style="display: flex; gap: 12px; justify-content: center;">
        <button mat-stroked-button
          style="border-color: var(--border-color); color: var(--text-secondary); font-weight: 600; padding: 0 20px; border-radius: 6px; height: 40px;"
          (click)="dialogRef.close(false)">
          Cancelar
        </button>
        <button mat-flat-button
          [disabled]="data?.exibirInputMotivo && motivo.trim().length < 5"
          [style.background-color]="(data?.exibirInputMotivo && motivo.trim().length < 5) ? 'var(--bg-subtle)' : (data?.corConfirmar || '#dc2626')"
          [style.color]="(data?.exibirInputMotivo && motivo.trim().length < 5) ? 'var(--text-muted)' : '#ffffff'"
          style="font-weight: 600; padding: 0 20px; border-radius: 6px; height: 40px;"
          (click)="confirmar()">
          {{ data?.textoConfirmar || 'Excluir' }}
        </button>
      </div>
    </div>
  `
})
export class ConfirmDialogComponent {
  public dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);
  public data = inject(MAT_DIALOG_DATA);
  public motivo = '';

  confirmar(): void {
    if (this.data?.exibirInputMotivo) {
      this.dialogRef.close({ confirmado: true, motivo: this.motivo.trim() });
    } else {
      this.dialogRef.close(true);
    }
  }
}
