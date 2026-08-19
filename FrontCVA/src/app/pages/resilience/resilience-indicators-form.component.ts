import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NbButtonModule, NbCardModule, NbInputModule, NbSpinnerModule, NbToastrService } from '@nebular/theme';
import { ResilienceService } from '../../@core/services/domain/resilience.service';
import { ResilienceNationalIndicatorsDto } from '../../@core/models/resilience.model';

type ScoreKey = 'gainScore' | 'readinessScore' | 'waterScore' | 'foodScore' | 'healthScore' | 'ecosystemsScore' | 'habitatScore' | 'infrastructureScore';

interface ScoreField {
  key: ScoreKey;
  label: string;
}

const SCORE_FIELDS: ScoreField[] = [
  { key: 'gainScore', label: 'Score global ND-GAIN' },
  { key: 'readinessScore', label: 'Score de préparation (readiness)' },
  { key: 'waterScore', label: 'Eau' },
  { key: 'foodScore', label: 'Alimentation' },
  { key: 'healthScore', label: 'Santé' },
  { key: 'ecosystemsScore', label: 'Écosystèmes' },
  { key: 'habitatScore', label: 'Habitat' },
  { key: 'infrastructureScore', label: 'Infrastructure' },
];

/** Form-only view model: same shape as the DTO but scores are 0-100 (UI
 * scale) and left undefined until the user types something or an existing
 * submission is loaded - never defaulted to 0, so an accidental submit can't
 * silently zero out every sector. */
type FormValues = { year: number } & Partial<Record<ScoreKey, number>>;

function emptyForm(year: number): FormValues {
  return { year };
}

function toFormValues(dto: ResilienceNationalIndicatorsDto): FormValues {
  const form: FormValues = { year: dto.year };
  for (const field of SCORE_FIELDS) {
    form[field.key] = dto[field.key] * 100;
  }
  return form;
}

/**
 * PFN/SUPERADMIN-only form to submit real national resilience indicators for
 * a given year, as a complement to the historical ND-GAIN academic dataset.
 * Route-guarded by RoleGuard (data: { roles: ['SUPERADMIN','PFN'] }); this
 * component has no additional client-side role check since the guard is the
 * actual security boundary, mirroring the backend @PreAuthorize.
 *
 * Scale note: the form and its sliders/inputs are 0-100 (matching the
 * scenario simulator), while the backend/table/model always store and
 * expect 0-1 - conversion happens only at the API boundary here
 * (submit: /100, load: *100). Storage and predictor.py are untouched.
 */
@Component({
  selector: 'ngx-resilience-indicators-form',
  standalone: true,
  imports: [CommonModule, FormsModule, NbCardModule, NbInputModule, NbButtonModule, NbSpinnerModule],
  templateUrl: './resilience-indicators-form.component.html',
  styleUrls: ['./resilience-indicators-form.component.scss'],
})
export class ResilienceIndicatorsFormComponent implements OnInit {
  scoreFields = SCORE_FIELDS;
  indicators: FormValues = emptyForm(new Date().getFullYear());
  history: ResilienceNationalIndicatorsDto[] = [];

  loading = true;
  saving = false;

  constructor(private resilienceService: ResilienceService, private toastrService: NbToastrService) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  onYearChange(): void {
    const existing = this.history.find(h => h.year === this.indicators.year);
    this.indicators = existing ? toFormValues(existing) : emptyForm(this.indicators.year);
  }

  submit(): void {
    if (!this.isValid()) {
      this.toastrService.warning('Toutes les valeurs doivent être renseignées, entre 0 et 100.', 'Attention');
      return;
    }

    const payload: ResilienceNationalIndicatorsDto = {
      year: this.indicators.year,
      gainScore: this.indicators.gainScore! / 100,
      readinessScore: this.indicators.readinessScore! / 100,
      waterScore: this.indicators.waterScore! / 100,
      foodScore: this.indicators.foodScore! / 100,
      healthScore: this.indicators.healthScore! / 100,
      ecosystemsScore: this.indicators.ecosystemsScore! / 100,
      habitatScore: this.indicators.habitatScore! / 100,
      infrastructureScore: this.indicators.infrastructureScore! / 100,
    };

    this.saving = true;
    this.resilienceService.submitNationalIndicators(payload).subscribe({
      next: saved => {
        this.toastrService.success(`Indicateurs ${saved.year} enregistrés avec succès.`, 'Succès');
        this.saving = false;
        this.loadHistory();
      },
      error: err => {
        this.toastrService.danger(err.error?.message || 'Erreur lors de la sauvegarde.', 'Erreur');
        this.saving = false;
      },
    });
  }

  private isValid(): boolean {
    return this.scoreFields.every(field => {
      const value = this.indicators[field.key];
      return value !== null && value !== undefined && value >= 0 && value <= 100;
    });
  }

  private loadHistory(): void {
    this.loading = true;
    this.resilienceService.getNationalIndicators().subscribe({
      next: history => {
        this.history = history;
        const current = history.find(h => h.year === this.indicators.year);
        if (current) {
          this.indicators = toFormValues(current);
        }
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }
}
