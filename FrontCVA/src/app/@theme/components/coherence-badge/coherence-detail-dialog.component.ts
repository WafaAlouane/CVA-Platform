import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NbCardModule, NbButtonModule, NbIconModule, NbDialogRef } from '@nebular/theme';
import { CoherenceDistributionDetail, CoherenceResult } from '../../../@core/models/coherence.model';

interface DistributionRow extends CoherenceDistributionDetail {
  explanation: string;
}

/**
 * Detail panel opened on click of cva-coherence-badge. Only ever renders
 * fields that actually came back from the ai-service response — never
 * fabricates figures for LOW confidence / unavailable results.
 */
@Component({
  selector: 'cva-coherence-detail-dialog',
  standalone: true,
  imports: [CommonModule, NbCardModule, NbButtonModule, NbIconModule],
  template: `
    <nb-card class="coherence-detail-card">
      <nb-card-header class="detail-header">
        <span>Détail de l'analyse de cohérence</span>
        <button nbButton ghost size="small" class="close-icon-btn" (click)="close()" aria-label="Fermer">
          <nb-icon icon="close-outline"></nb-icon>
        </button>
      </nb-card-header>
      <nb-card-body class="detail-body">
        <p *ngIf="!hasUsableData" class="insufficient-message">{{ insufficientMessage }}</p>

        <ng-container *ngIf="hasUsableData">
          <div *ngIf="temporalUsable" class="temporal-block">
            <h6>Analyse temporelle</h6>
            <ul class="detail-list">
              <li><strong>Valeur déclarée&nbsp;:</strong> {{ declaredValue ?? '—' }}</li>
              <li><strong>Valeur attendue&nbsp;:</strong> {{ temporal!.expected_value ?? '—' }}</li>
              <li *ngIf="temporal!.expected_range"><strong>Plage plausible&nbsp;:</strong> {{ temporal!.expected_range![0] }}–{{ temporal!.expected_range![1] }}</li>
              <li><strong>Score brut&nbsp;:</strong> {{ temporal!.score ?? '—' }}</li>
              <li><strong>Confiance&nbsp;:</strong> {{ temporal!.confidence }}</li>
            </ul>
            <p class="explanation">{{ temporalExplanation }}</p>
          </div>

          <div *ngIf="distributionUsable" class="distribution-block">
            <h6>Analyse de répartition sectorielle</h6>
            <table class="distribution-table">
              <thead>
                <tr>
                  <th>Secteur</th>
                  <th>Déclaré (%)</th>
                  <th>Attendu (%)</th>
                  <th>Écart</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let row of distributionRows">
                  <td>{{ row.activity_sector_code }}</td>
                  <td>{{ row.declared_pct }}</td>
                  <td>{{ row.expected_pct }}</td>
                  <td>{{ row.deviation }}</td>
                </tr>
              </tbody>
            </table>
            <p class="explanation" *ngFor="let row of distributionRows">{{ row.explanation }}</p>
          </div>
        </ng-container>
      </nb-card-body>
      <nb-card-footer class="detail-footer">
        <button nbButton size="small" status="basic" (click)="close()">Fermer</button>
      </nb-card-footer>
    </nb-card>
  `,
  styles: [`
    .coherence-detail-card {
      max-width: 32rem;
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
      list-style: none;
      padding: 0;
      margin: 0 0 0.75rem;
    }
    .detail-list li {
      margin-bottom: 0.25rem;
    }
    .explanation {
      font-style: italic;
      color: var(--text-hint-color, #8f9bb3);
    }
    .distribution-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 0.5rem;
    }
    .distribution-table th,
    .distribution-table td {
      padding: 0.25rem 0.5rem;
      text-align: left;
      border-bottom: 1px solid var(--divider-color, #e4e9f2);
    }
    .insufficient-message {
      margin: 0;
    }
  `]
})
export class CoherenceDetailDialogComponent {
  result: CoherenceResult | null = null;
  declaredValue?: number;

  constructor(private dialogRef: NbDialogRef<CoherenceDetailDialogComponent>) {}

  get temporal() {
    return this.result?.temporal_anomaly ?? null;
  }

  get temporalUsable(): boolean {
    return !!this.temporal && this.temporal.confidence !== 'LOW';
  }

  get distributionUsable(): boolean {
    return !!this.result?.distribution_anomaly?.details?.length;
  }

  get hasUsableData(): boolean {
    if (!this.result || this.result.unavailable) {
      return false;
    }
    return this.temporalUsable || this.distributionUsable;
  }

  get insufficientMessage(): string {
    if (!this.result || this.result.unavailable) {
      return 'Analyse indisponible';
    }
    return 'Historique insuffisant pour une analyse fiable';
  }

  get temporalExplanation(): string {
    const t = this.temporal;
    if (!t || t.confidence === 'LOW') {
      return '';
    }
    const range = t.expected_range ? `${t.expected_range[0]}–${t.expected_range[1]}` : '—';
    return `Le modèle a comparé cette valeur à l'historique des campagnes validées de ce flux. `
      + `Valeur attendue : ${t.expected_value ?? '—'} (plage plausible ${range}). `
      + `Confiance ${t.confidence}.`;
  }

  get distributionRows(): DistributionRow[] {
    const details = this.result?.distribution_anomaly?.details ?? [];
    return details.map(d => ({
      ...d,
      explanation: `Le secteur ${d.activity_sector_code} représente ${d.declared_pct}% de cette déclaration, `
        + `alors que la répartition historique de ce flux montre plutôt ${d.expected_pct}% — écart de ${d.deviation} points.`
    }));
  }

  close(): void {
    this.dialogRef.close();
  }
}
