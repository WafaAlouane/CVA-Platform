import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NbBadgeModule, NbTooltipModule, NbSpinnerModule, NbDialogService } from '@nebular/theme';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CoherenceService } from '../../../@core/services/domain/coherence.service';
import { CoherenceResult } from '../../../@core/models/coherence.model';
import { CoherenceDetailDialogComponent } from './coherence-detail-dialog.component';

type BadgeStatus = 'danger' | 'success' | 'basic';
type BadgeState = 'anomaly' | 'coherent' | 'low-confidence' | 'unavailable';

const UNAVAILABLE_MESSAGE = 'Analyse de cohérence indisponible';

/**
 * Displays the ai-service coherence check result (temporal/distribution
 * anomaly) for a given ActivityData, as a small non-blocking badge.
 * Never interferes with the submit/validate/reject workflow: the call is
 * read-only and failures degrade to a neutral "basic" badge.
 *
 * :host is forced `position: relative` and the inner nb-badge is forced
 * `position: static` because Nebular's nb-badge is absolute-positioned by
 * design (meant to sit in a corner of a parent) — left unchecked it escapes
 * to whatever positioned ancestor exists in the DOM (e.g. the page shell),
 * rendering as a floating banner instead of an inline table-cell badge.
 */
@Component({
  selector: 'cva-coherence-badge',
  standalone: true,
  imports: [CommonModule, NbBadgeModule, NbTooltipModule, NbSpinnerModule],
  template: `
    <nb-spinner *ngIf="loading" size="tiny" status="basic"></nb-spinner>
    <nb-badge
      *ngIf="!loading"
      class="coherence-badge"
      [ngClass]="'state-' + state"
      [text]="label"
      [status]="badgeStatus"
      [nbTooltip]="tooltipMessage"
      (click)="openDetail($event)"
    ></nb-badge>
  `,
  styles: [`
    :host {
      display: inline-block;
      position: relative;
    }
    :host ::ng-deep nb-badge.coherence-badge {
      position: static !important;
      display: inline-block;
      cursor: pointer;
    }
    /* LOW confidence and unavailable both need a neutral gray, distinct from
       Nebular's "basic" status which renders light blue in this theme and
       was being confused with the green "Cohérent" success badge. */
    :host ::ng-deep nb-badge.coherence-badge.state-low-confidence,
    :host ::ng-deep nb-badge.coherence-badge.state-unavailable {
      background-color: #8f9bb3 !important;
      color: #ffffff !important;
    }
  `]
})
export class CoherenceBadgeComponent implements OnInit, OnDestroy {
  @Input() activityDataId!: number;
  @Input() declaredValue?: number;

  loading = true;
  badgeStatus: BadgeStatus = 'basic';
  state: BadgeState = 'unavailable';
  label = '…';
  tooltipMessage = '';
  result: CoherenceResult | null = null;

  private destroy$ = new Subject<void>();

  constructor(private coherenceService: CoherenceService, private dialogService: NbDialogService) {}

  ngOnInit(): void {
    if (!this.activityDataId) {
      this.loading = false;
      this.state = 'unavailable';
      this.badgeStatus = 'basic';
      this.label = 'Indisponible';
      this.tooltipMessage = 'Aucune donnée à analyser.';
      return;
    }

    this.coherenceService.getCoherence(this.activityDataId)
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        this.result = result;
        this.applyResult(result);
        this.loading = false;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  openDetail(event: Event): void {
    event.stopPropagation();
    this.dialogService.open(CoherenceDetailDialogComponent, {
      context: {
        result: this.result,
        declaredValue: this.declaredValue
      },
      closeOnEsc: true,
      closeOnBackdropClick: true
    });
  }

  private applyResult(result: CoherenceResult | null): void {
    if (!result || result.unavailable) {
      this.state = 'unavailable';
      this.badgeStatus = 'basic';
      this.label = 'Indisponible';
      this.tooltipMessage = UNAVAILABLE_MESSAGE;
      return;
    }

    const hasAnomaly = !!result.temporal_anomaly?.is_anomaly || !!result.distribution_anomaly?.is_anomaly;
    const confidence = result.temporal_anomaly?.confidence;

    if (hasAnomaly) {
      this.state = 'anomaly';
      this.badgeStatus = 'danger';
      this.label = 'Anomalie';
    } else if (confidence === 'LOW') {
      this.state = 'low-confidence';
      this.badgeStatus = 'basic';
      this.label = 'Confiance faible';
    } else {
      this.state = 'coherent';
      this.badgeStatus = 'success';
      this.label = 'Cohérent';
    }

    this.tooltipMessage = result.message || '';
  }
}
