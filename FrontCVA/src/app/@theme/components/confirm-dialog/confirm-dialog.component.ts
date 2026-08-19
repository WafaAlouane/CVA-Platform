import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NbButtonModule, NbCardModule, NbDialogRef } from '@nebular/theme';

/**
 * Dialogue de confirmation générique (titre + message + Annuler/Confirmer).
 * Se ferme avec `true` si confirmé, `false` si annulé.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, NbCardModule, NbButtonModule],
  template: `
    <nb-card class="confirm-dialog-card">
      <nb-card-header>{{ title }}</nb-card-header>
      <nb-card-body>
        <p>{{ message }}</p>
      </nb-card-body>
      <nb-card-footer class="confirm-dialog-footer">
        <button nbButton size="small" status="basic" (click)="cancel()">{{ cancelLabel }}</button>
        <button nbButton size="small" [status]="confirmStatus" (click)="confirm()">{{ confirmLabel }}</button>
      </nb-card-footer>
    </nb-card>
  `,
  styles: [`
    .confirm-dialog-card {
      max-width: 26rem;
      margin: 0;
    }
    .confirm-dialog-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
    }
  `]
})
export class ConfirmDialogComponent {
  @Input() title = 'Confirmer';
  @Input() message = '';
  @Input() confirmLabel = 'Confirmer';
  @Input() cancelLabel = 'Annuler';
  @Input() confirmStatus = 'primary';

  constructor(private dialogRef: NbDialogRef<ConfirmDialogComponent>) {}

  confirm(): void {
    this.dialogRef.close(true);
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
