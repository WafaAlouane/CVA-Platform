import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NbButtonModule, NbCardModule, NbDialogRef, NbIconModule } from '@nebular/theme';

@Component({
  selector: 'app-landing-doc-dialog',
  standalone: true,
  imports: [CommonModule, NbCardModule, NbButtonModule, NbIconModule],
  template: `
    <nb-card class="doc-dialog-card">
      <nb-card-header class="doc-dialog-header">
        <span>CVA Platform</span>
        <button nbButton ghost size="small" class="close-icon-btn" (click)="close()" aria-label="Fermer">
          <nb-icon icon="close-outline"></nb-icon>
        </button>
      </nb-card-header>
      <nb-card-body class="doc-dialog-body">
        <p>
          La <strong>CVA Platform</strong> (Climate Vulnerability &amp; Assessment) est la solution
          nationale de gouvernance des données climatiques pour la Tunisie, conforme aux standards
          UNFCCC BTR (Bilan Transparent Renforcé).
        </p>
        <p>
          Elle centralise la collecte, la validation et le reporting des inventaires nationaux de
          gaz à effet de serre selon les méthodologies IPCC/CCNUCC, avec un module d'évaluation de
          la résilience climatique par intelligence artificielle.
        </p>
        <p class="doc-dialog-note">Documentation technique complète en cours de rédaction.</p>
      </nb-card-body>
      <nb-card-footer class="doc-dialog-footer">
        <button nbButton size="small" status="basic" (click)="close()">Fermer</button>
      </nb-card-footer>
    </nb-card>
  `,
  styles: [`
    .doc-dialog-card {
      max-width: 28rem;
      margin: 0;
    }
    .doc-dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .close-icon-btn {
      padding: 0;
      min-width: 1.5rem;
    }
    .doc-dialog-body p {
      margin: 0 0 0.75rem;
      line-height: 1.5;
    }
    .doc-dialog-note {
      color: var(--text-hint-color, #8f9bb3);
      font-style: italic;
      margin-bottom: 0 !important;
    }
  `]
})
export class LandingDocDialogComponent {
  constructor(private dialogRef: NbDialogRef<LandingDocDialogComponent>) {}

  close(): void {
    this.dialogRef.close();
  }
}
