import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NbButtonModule, NbCardModule, NbDialogRef, NbIconModule } from '@nebular/theme';
import { ResilienceConfidence } from '../../@core/models/resilience.model';

const CONFIDENCE_MEANING: Record<ResilienceConfidence, string> = {
  HIGH: "L'historique disponible pour ce pays est suffisamment long pour une prévision fiable.",
  MEDIUM: "L'historique disponible est correct mais limité : la prévision doit être interprétée avec prudence.",
  LOW: "L'historique disponible est minimal (tout juste suffisant pour construire une séquence d'entrée) : la prévision est peu fiable.",
};

const CONFIDENCE_LABEL: Record<ResilienceConfidence, string> = {
  HIGH: 'Confiance élevée (HIGH)',
  MEDIUM: 'Confiance moyenne (MEDIUM)',
  LOW: 'Confiance faible (LOW)',
};

/**
 * Detail panel opened on click of the resilience page's confidence badge.
 * Mirrors cva-coherence-badge's detail dialog: only ever renders figures
 * that actually came back from the ai-service response.
 */
@Component({
  selector: 'ngx-resilience-confidence-dialog',
  standalone: true,
  imports: [CommonModule, NbCardModule, NbButtonModule, NbIconModule],
  template: `
    <nb-card class="confidence-detail-card">
      <nb-card-header class="detail-header">
        <span>Fiabilité de la prévision de résilience</span>
        <button nbButton ghost size="small" class="close-icon-btn" (click)="close()" aria-label="Fermer">
          <nb-icon icon="close-outline"></nb-icon>
        </button>
      </nb-card-header>
      <nb-card-body class="detail-body">
        <p *ngIf="unavailable" class="insufficient-message">
          {{ message || 'Analyse indisponible pour ce pays.' }}
        </p>

        <ng-container *ngIf="!unavailable && confidence">
          <p class="current-level">
            Niveau actuel : <strong>{{ CONFIDENCE_LABEL[confidence] }}</strong>
          </p>
          <p class="meaning">{{ CONFIDENCE_MEANING[confidence] }}</p>

          <h6>Règle de calcul</h6>
          <ul class="detail-list">
            <li>HIGH si ≥ 20 ans de données</li>
            <li>MEDIUM si 10 à 19 ans de données</li>
            <li>LOW si 8 à 9 ans de données (8 ans = minimum requis pour construire une séquence)</li>
          </ul>

          <h6>Exemple concret pour {{ iso3 }}</h6>
          <p class="example">
            {{ iso3 }} dispose de <strong>{{ yearsAvailable }}</strong> années de données complètes
            dans le jeu ND-GAIN, ce qui donne un niveau <strong>{{ confidence }}</strong>.
          </p>
        </ng-container>
      </nb-card-body>
      <nb-card-footer class="detail-footer">
        <button nbButton size="small" status="basic" (click)="close()">Fermer</button>
      </nb-card-footer>
    </nb-card>
  `,
  styles: [`
    .confidence-detail-card {
      max-width: 28rem;
      max-height: 85vh;
      margin: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .detail-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex: 0 0 auto;
    }
    .close-icon-btn {
      padding: 0;
      min-width: 1.5rem;
    }
    .detail-body {
      flex: 1 1 auto;
      overflow-y: auto;
      min-height: 0;
    }
    .detail-footer {
      flex: 0 0 auto;
    }
    .detail-list {
      margin: 0 0 0.75rem;
      padding-left: 1.25rem;
    }
    .detail-list li {
      margin-bottom: 0.25rem;
    }
    .meaning {
      color: var(--text-hint-color, #8f9bb3);
      font-style: italic;
    }
    .example {
      background: rgba(0, 102, 153, 0.06);
      border-radius: 6px;
      padding: 0.5rem 0.75rem;
    }
    .insufficient-message {
      margin: 0;
    }
  `]
})
export class ResilienceConfidenceDialogComponent {
  // These properties are populated by NbDialogService via the `context`
  // object passed to open(), exactly like CoherenceDetailDialogComponent's
  // `result` / `declaredValue` inputs.
  confidence: ResilienceConfidence | null = null;
  yearsAvailable = 0;
  iso3 = '';
  unavailable = false;
  message = '';

  readonly CONFIDENCE_MEANING = CONFIDENCE_MEANING;
  readonly CONFIDENCE_LABEL = CONFIDENCE_LABEL;

  constructor(private dialogRef: NbDialogRef<ResilienceConfidenceDialogComponent>) {}

  close(): void {
    this.dialogRef.close();
  }
}
