import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ActivityDataService } from '../../../@core/services/domain/activity-data.service';
import { ActivityData, VentilationLine, VentilationDimension } from '../../../@core/models/activity-data.model';
import { NbToastrService } from '@nebular/theme';

// Import reference data services
import { FluxService } from '../../../@core/services/domain/flux.service';
import { TerritoryService } from '../../../@core/services/domain/territory.service';
import { ActivitySectorService } from '../../../@core/services/domain/activity-sector.service';
import { TechnologyService } from '../../../@core/services/domain/technology.service';

// Import models
import { Flux } from '../../../@core/models/flux.model';
import { Territory, TerritoryType } from '../../../@core/models/territory.model';
import { ActivitySector } from '../../../@core/models/activity-sector.model';
import { Technology } from '../../../@core/models/technology.model';

// Form interfaces
interface L0Form {
  fluxId: number | null;
  method: string;
  description: string;
  quantity: number | null;
  unit: string;
  source: string;
}

interface VentilationLineForm {
  id?: number;
  territoryId?: number;
  territoryName?: string;
  sectorId?: number;
  sectorName?: string;
  technologyId?: number;
  technologyName?: string;
  description?: string;
  value: number;
  percentage: number;
}

interface L4LineForm {
  id?: number;
  posteId: string;
  fluxId: number | null;
  unit: string;
  quantity: number;
}

const POSTE_L4_BY_ID: Record<string, string> = {
  '1': 'ENERGIE_DIRECTE',
  '2': 'ELECTRICITE',
  '3': 'PROCEDES_INDUSTRIELS',
  '4': 'TRANSPORT',
  '5': 'DECHETS',
  '6': 'ACHATS',
  '7': 'DIVERS',
};

@Component({
  selector: 'ngx-unified-activity',
  templateUrl: './unified-activity.component.html',
  styleUrls: ['./unified-activity.component.scss']
})
export class UnifiedActivityComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  loading = true;
  activityDataList: ActivityData[] = [];
  campaignId: number;
  campaignName: string = '';
  campaignYear: number;
  sectorName: string = '';
  organismName: string = '';
  
  // Active level tab (0-4)
  activeLevel: number = 0;

  // L0 Form
  l0Form: L0Form = this.getEmptyL0Form();
  editingL0Id: number | null = null;

  // L1 Ventilation (Territory)
  selectedL0ForL1: number | null = null;
  selectedL0Data: ActivityData | null = null;
  l1Lines: VentilationLineForm[] = [];

  // L2 Ventilation (Sector)
  selectedL0ForL2: number | null = null;
  selectedL0DataL2: ActivityData | null = null;
  l2Lines: VentilationLineForm[] = [];

  // L3 Ventilation (Technology)
  selectedL0ForL3: number | null = null;
  selectedL0DataL3: ActivityData | null = null;
  l3Lines: VentilationLineForm[] = [];

  // L4 Installation Bilan
  l4Lines: L4LineForm[] = [];

  // Reference data loaded from API
  availableFluxes: Flux[] = [];
  availableTerritories: Territory[] = [];
  availableSectors: ActivitySector[] = [];
  availableTechnologies: Technology[] = [];

  // Loading state for reference data
  loadingRefData = false;

  // For display
  VentilationDimension = VentilationDimension;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private activityDataService: ActivityDataService,
    private toastr: NbToastrService,
    private fluxService: FluxService,
    private territoryService: TerritoryService,
    private activitySectorService: ActivitySectorService,
    private technologyService: TechnologyService
  ) {}

  ngOnInit(): void {
    this.loadReferenceData();
    
    // Get campaignId from parent route
    this.route.parent?.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.campaignId = +params['campaignId'];
        if (this.campaignId) {
          this.loadActivityData();
        }
      });

    // Fallback: try to get from current route or URL
    if (!this.campaignId) {
      const urlParts = this.router.url.split('/');
      const campaignsIndex = urlParts.indexOf('campaigns');
      if (campaignsIndex !== -1 && urlParts[campaignsIndex + 1]) {
        const potentialId = +urlParts[campaignsIndex + 1];
        if (!isNaN(potentialId)) {
          this.campaignId = potentialId;
          this.loadActivityData();
        }
      }
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ==================== Reference Data ====================
  loadReferenceData(): void {
    this.loadingRefData = true;
    
    // Load all reference data from API services in parallel
    forkJoin({
      fluxes: this.fluxService.findAll(),
      territories: this.territoryService.getRegions(),
      sectors: this.activitySectorService.findActive(),
      technologies: this.technologyService.findAll()
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (data) => {
        this.availableFluxes = data.fluxes;
        this.availableTerritories = data.territories;
        this.availableSectors = data.sectors;
        this.availableTechnologies = data.technologies;
        this.loadingRefData = false;
      },
      error: (error) => {
        console.error('Error loading reference data:', error);
        this.toastr.danger('Erreur lors du chargement des données de référence', 'Erreur');
        this.loadingRefData = false;
      }
    });
  }

  // ==================== Tab Management ====================
  setActiveLevel(level: number): void {
    this.activeLevel = level;
  }

  // ==================== Data Loading ====================
  loadActivityData(afterLoad?: () => void): void {
    this.loading = true;
    this.activityDataService.findByCampaignId(this.campaignId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.activityDataList = data;
          if (data.length > 0) {
            this.campaignName = data[0].campaignName || '';
            this.campaignYear = data[0].campaignYear || 0;
          }

          // Re-hydrate selected L0 contexts so UI shows latest saved lines
          if (this.selectedL0ForL1) this.loadL1Ventilation();
          if (this.selectedL0ForL2) this.loadL2Ventilation();
          if (this.selectedL0ForL3) this.loadL3Ventilation();
          this.loadL4FromSelected();

          this.loading = false;
          afterLoad?.();
        },
        error: (error) => {
          console.error('Error loading activity data:', error);
          this.loading = false;
        }
      });
  }

  private loadL4FromSelected(): void {
    const targetId = this.selectedL0ForL3 || this.selectedL0ForL2 || this.selectedL0ForL1 || this.editingL0Id;
    if (!targetId) return;

    const data = this.activityDataList.find(d => d.id === targetId) || null;
    const lines = (data as any)?.installationBilan as any[] | undefined;
    if (!lines || lines.length === 0) {
      this.l4Lines = [];
      return;
    }

    const posteIdByName: Record<string, string> = {
      ENERGIE_DIRECTE: '1',
      ELECTRICITE: '2',
      PROCEDES_INDUSTRIELS: '3',
      TRANSPORT: '4',
      DECHETS: '5',
      ACHATS: '6',
      DIVERS: '7',
    };

    this.l4Lines = lines.map(l => ({
      id: l.id,
      posteId: posteIdByName[l.poste] ?? '1',
      fluxId: l.fluxId ?? null,
      unit: l.unit ?? 'tonnes',
      quantity: l.quantity ?? 0,
    }));
  }

  // ==================== L0 Operations ====================
  getEmptyL0Form(): L0Form {
    return {
      fluxId: null,
      method: '',
      description: '',
      quantity: null,
      unit: 'tonnes',
      source: ''
    };
  }

  resetL0Form(): void {
    this.l0Form = this.getEmptyL0Form();
    this.editingL0Id = null;
  }

  editL0(data: ActivityData): void {
    this.l0Form = {
      fluxId: data.fluxId,
      method: 'consommation', // Default
      description: data.comment || '',
      quantity: data.valueL0,
      unit: data.unit,
      source: data.source || ''
    };
    this.editingL0Id = data.id;
    this.toastr.info('Données chargées pour modification', 'Édition');
  }

  deleteL0(data: ActivityData): void {
    if (confirm(`Confirmer la suppression de "${data.fluxName}"?`)) {
      this.activityDataService.delete(data.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.activityDataList = this.activityDataList.filter(d => d.id !== data.id);
            this.toastr.success('Donnée supprimée', 'Succès');
          },
          error: (error) => {
            console.error('Error deleting activity data:', error);
            this.toastr.danger('Suppression impossible', 'Erreur');
          }
        });
    }
  }

  submitL0(): void {
    if (!this.l0Form.fluxId || !this.l0Form.quantity) {
      this.toastr.warning('Veuillez remplir tous les champs obligatoires', 'Validation');
      return;
    }

    const payload: Partial<ActivityData> = {
      campaignId: this.campaignId,
      fluxId: this.l0Form.fluxId,
      unit: this.l0Form.unit,
      valueL0: this.l0Form.quantity,
      source: this.l0Form.source,
      comment: this.l0Form.description,
    };

    const request$ = this.editingL0Id
      ? this.activityDataService.update(this.editingL0Id, payload as ActivityData)
      : this.activityDataService.create(payload as ActivityData);

    request$
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.toastr.success('Donnée L0 enregistrée', 'Succès');
          this.resetL0Form();
          this.loadActivityData();
        },
        error: (error) => {
          console.error('Error saving activity data:', error);
          this.toastr.danger('Enregistrement impossible', 'Erreur');
        }
      });
  }

  // ==================== L1 Ventilation (Territory) ====================
  loadL1Ventilation(): void {
    if (!this.selectedL0ForL1) {
      this.selectedL0Data = null;
      this.l1Lines = [];
      return;
    }
    
    this.selectedL0Data = this.activityDataList.find(d => d.id === this.selectedL0ForL1) || null;
    
    if (this.selectedL0Data && this.selectedL0Data.ventilations) {
      this.l1Lines = this.selectedL0Data.ventilations
        .filter(v => v.dimension === VentilationDimension.TERRITORY)
        .map(v => ({
          id: v.id,
          territoryId: v.territoryId,
          territoryName: v.territoryName,
          value: v.value || 0,
          percentage: v.percentage || 0
        }));
    } else {
      this.l1Lines = [];
    }
  }

  addTerritory(): void {
    this.l1Lines.push({
      territoryId: undefined,
      value: 0,
      percentage: 0
    });
  }

  onTerritoryChange(line: VentilationLineForm): void {
    const territory = this.availableTerritories.find(t => t.id === line.territoryId);
    line.territoryName = territory?.name;
  }

  getL1VentilatedTotal(): number {
    return this.l1Lines.reduce((sum, line) => sum + (line.value || 0), 0);
  }

  getL1Percentage(): number {
    if (!this.selectedL0Data || !this.selectedL0Data.valueL0) return 0;
    return (this.getL1VentilatedTotal() / this.selectedL0Data.valueL0) * 100;
  }

  getL1CoherenceClass(): string {
    const percentage = this.getL1Percentage();
    if (Math.abs(percentage - 100) < 0.01) return 'coherence-valid';
    if (percentage > 100) return 'coherence-invalid';
    return 'coherence-warning';
  }

  getL1CoherenceMessage(): string {
    const percentage = this.getL1Percentage();
    if (Math.abs(percentage - 100) < 0.01) {
      return '✓ La ventilation est cohérente avec le total national';
    }
    if (percentage > 100) {
      return '✗ La ventilation dépasse le total national';
    }
    return `⚠ Ventilation incomplète (${this.formatNumber(percentage)}%)`;
  }

  autoBalanceL1(): void {
    if (!this.selectedL0Data || this.l1Lines.length === 0) return;
    
    const total = this.selectedL0Data.valueL0;
    const equalShare = total / this.l1Lines.length;
    const equalPercentage = 100 / this.l1Lines.length;
    
    this.l1Lines.forEach(line => {
      line.value = equalShare;
      line.percentage = equalPercentage;
    });
    
    this.toastr.info('Ventilation équilibrée automatiquement', 'Info');
  }

  submitL1(): void {
    if (!this.selectedL0ForL1) {
      this.toastr.warning('Veuillez sélectionner un flux L0', 'Validation');
      return;
    }

    const ventilations: VentilationLine[] = this.l1Lines
      .filter(l => !!l.territoryId)
      .map(l => ({
        id: l.id,
        dimension: VentilationDimension.TERRITORY,
        territoryId: l.territoryId,
        value: l.value || 0,
        comment: l.description,
      }));

    this.activityDataService.addVentilations(this.selectedL0ForL1, VentilationDimension.TERRITORY, ventilations)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.toastr.success('Ventilation L1 enregistrée', 'Succès');
          this.loadActivityData();
        },
        error: (error) => {
          console.error('Error saving L1 ventilations:', error);
          this.toastr.danger('Enregistrement L1 impossible', 'Erreur');
        }
      });
  }

  // ==================== L2 Ventilation (Sector) ====================
  loadL2Ventilation(): void {
    if (!this.selectedL0ForL2) {
      this.selectedL0DataL2 = null;
      this.l2Lines = [];
      return;
    }
    
    this.selectedL0DataL2 = this.activityDataList.find(d => d.id === this.selectedL0ForL2) || null;
    
    if (this.selectedL0DataL2 && this.selectedL0DataL2.ventilations) {
      this.l2Lines = this.selectedL0DataL2.ventilations
        .filter(v => v.dimension === VentilationDimension.SECTOR)
        .map(v => ({
          id: v.id,
          sectorId: v.sectorId,
          sectorName: v.sectorName,
          value: v.value || 0,
          percentage: v.percentage || 0
        }));
    } else {
      this.l2Lines = [];
    }
  }

  addSector(): void {
    this.l2Lines.push({
      sectorId: undefined,
      value: 0,
      percentage: 0
    });
  }

  onSectorChange(line: VentilationLineForm): void {
    const sector = this.availableSectors.find(s => s.id === line.sectorId);
    line.sectorName = sector?.name;
  }

  getL2VentilatedTotal(): number {
    return this.l2Lines.reduce((sum, line) => sum + (line.value || 0), 0);
  }

  getL2Percentage(): number {
    if (!this.selectedL0DataL2 || !this.selectedL0DataL2.valueL0) return 0;
    return (this.getL2VentilatedTotal() / this.selectedL0DataL2.valueL0) * 100;
  }

  getL2CoherenceClass(): string {
    const percentage = this.getL2Percentage();
    if (Math.abs(percentage - 100) < 0.01) return 'coherence-valid';
    if (percentage > 100) return 'coherence-invalid';
    return 'coherence-warning';
  }

  getL2CoherenceMessage(): string {
    const percentage = this.getL2Percentage();
    if (Math.abs(percentage - 100) < 0.01) {
      return '✓ La ventilation est cohérente avec le total national';
    }
    if (percentage > 100) {
      return '✗ La ventilation dépasse le total national';
    }
    return `⚠ Ventilation incomplète (${this.formatNumber(percentage)}%)`;
  }

  autoBalanceL2(): void {
    if (!this.selectedL0DataL2 || this.l2Lines.length === 0) return;
    
    const total = this.selectedL0DataL2.valueL0;
    const equalShare = total / this.l2Lines.length;
    const equalPercentage = 100 / this.l2Lines.length;
    
    this.l2Lines.forEach(line => {
      line.value = equalShare;
      line.percentage = equalPercentage;
    });
    
    this.toastr.info('Ventilation équilibrée automatiquement', 'Info');
  }

  submitL2(): void {
    if (!this.selectedL0ForL2) {
      this.toastr.warning('Veuillez sélectionner un flux L0', 'Validation');
      return;
    }

    const ventilations: VentilationLine[] = this.l2Lines
      .filter(l => !!l.sectorId)
      .map(l => ({
        id: l.id,
        dimension: VentilationDimension.SECTOR,
        sectorId: l.sectorId,
        value: l.value || 0,
        comment: l.description,
      }));

    this.activityDataService.addVentilations(this.selectedL0ForL2, VentilationDimension.SECTOR, ventilations)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.toastr.success('Ventilation L2 enregistrée', 'Succès');
          this.loadActivityData();
        },
        error: (error) => {
          console.error('Error saving L2 ventilations:', error);
          this.toastr.danger('Enregistrement L2 impossible', 'Erreur');
        }
      });
  }

  // ==================== L3 Ventilation (Technology) ====================
  loadL3Ventilation(): void {
    if (!this.selectedL0ForL3) {
      this.selectedL0DataL3 = null;
      this.l3Lines = [];
      return;
    }
    
    this.selectedL0DataL3 = this.activityDataList.find(d => d.id === this.selectedL0ForL3) || null;
    
    if (this.selectedL0DataL3 && this.selectedL0DataL3.ventilations) {
      this.l3Lines = this.selectedL0DataL3.ventilations
        .filter(v => v.dimension === VentilationDimension.TECHNOLOGY)
        .map(v => ({
          id: v.id,
          technologyId: v.technologyId,
          technologyName: v.technologyName,
          description: '',
          value: v.value || 0,
          percentage: v.percentage || 0
        }));
    } else {
      this.l3Lines = [];
    }
  }

  addTechnology(): void {
    this.l3Lines.push({
      technologyId: undefined,
      description: '',
      value: 0,
      percentage: 0
    });
  }

  onTechnologyChange(line: VentilationLineForm): void {
    const tech = this.availableTechnologies.find(t => t.id === line.technologyId);
    line.technologyName = tech?.name;
  }

  getL3VentilatedTotal(): number {
    return this.l3Lines.reduce((sum, line) => sum + (line.value || 0), 0);
  }

  getL3Percentage(): number {
    if (!this.selectedL0DataL3 || !this.selectedL0DataL3.valueL0) return 0;
    return (this.getL3VentilatedTotal() / this.selectedL0DataL3.valueL0) * 100;
  }

  getL3CoherenceClass(): string {
    const percentage = this.getL3Percentage();
    if (Math.abs(percentage - 100) < 0.01) return 'coherence-valid';
    if (percentage > 100) return 'coherence-invalid';
    return 'coherence-warning';
  }

  getL3CoherenceMessage(): string {
    const percentage = this.getL3Percentage();
    if (Math.abs(percentage - 100) < 0.01) {
      return '✓ La ventilation est cohérente avec le total national';
    }
    if (percentage > 100) {
      return '✗ La ventilation dépasse le total national';
    }
    return `⚠ Ventilation incomplète (${this.formatNumber(percentage)}%)`;
  }

  autoBalanceL3(): void {
    if (!this.selectedL0DataL3 || this.l3Lines.length === 0) return;
    
    const total = this.selectedL0DataL3.valueL0;
    const equalShare = total / this.l3Lines.length;
    const equalPercentage = 100 / this.l3Lines.length;
    
    this.l3Lines.forEach(line => {
      line.value = equalShare;
      line.percentage = equalPercentage;
    });
    
    this.toastr.info('Ventilation équilibrée automatiquement', 'Info');
  }

  submitL3(): void {
    if (!this.selectedL0ForL3) {
      this.toastr.warning('Veuillez sélectionner un flux L0', 'Validation');
      return;
    }

    const ventilations: VentilationLine[] = this.l3Lines
      .filter(l => !!l.technologyId)
      .map(l => ({
        id: l.id,
        dimension: VentilationDimension.TECHNOLOGY,
        technologyId: l.technologyId,
        value: l.value || 0,
        comment: l.description,
      }));

    this.activityDataService.addVentilations(this.selectedL0ForL3, VentilationDimension.TECHNOLOGY, ventilations)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.toastr.success('Ventilation L3 enregistrée', 'Succès');
          this.loadActivityData();
        },
        error: (error) => {
          console.error('Error saving L3 ventilations:', error);
          this.toastr.danger('Enregistrement L3 impossible', 'Erreur');
        }
      });
  }

  // ==================== L4 Installation Bilan ====================
  addL4Line(): void {
    this.l4Lines.push({
      posteId: '1',
      fluxId: null,
      unit: 'tonnes',
      quantity: 0
    });
  }

  submitL4(): void {
    if (this.l4Lines.length === 0) {
      this.toastr.warning('Veuillez ajouter au moins une ligne', 'Validation');
      return;
    }

    const invalid = this.l4Lines.some(l => !l.fluxId || !l.quantity || !POSTE_L4_BY_ID[l.posteId]);
    if (invalid) {
      this.toastr.warning('Veuillez remplir tous les champs obligatoires', 'Validation');
      return;
    }

    const payload = this.l4Lines.map(l => ({
      id: l.id,
      poste: POSTE_L4_BY_ID[l.posteId],
      fluxId: l.fluxId as number,
      unit: l.unit,
      quantity: l.quantity,
    }));

    // Note: backend replaces all L4 lines for this ActivityData id
    // Here we attach L4 to the selected L0 in the active context (same page pattern)
    const targetId = this.selectedL0ForL3 || this.selectedL0ForL2 || this.selectedL0ForL1 || this.editingL0Id;
    if (!targetId) {
      this.toastr.warning('Veuillez sélectionner un flux L0', 'Validation');
      return;
    }

    this.activityDataService.replaceInstallationBilan(targetId, payload as any)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.toastr.success('Bilan L4 enregistré', 'Succès');
          this.loadActivityData();
        },
        error: (error) => {
          console.error('Error saving L4 installation bilan:', error);
          this.toastr.danger('Enregistrement L4 impossible', 'Erreur');
        }
      });
  }

  // ==================== Common Methods ====================
  updateFromQuantity(line: VentilationLineForm, level: string): void {
    let total = 0;
    switch (level) {
      case 'L1': total = this.selectedL0Data?.valueL0 || 0; break;
      case 'L2': total = this.selectedL0DataL2?.valueL0 || 0; break;
      case 'L3': total = this.selectedL0DataL3?.valueL0 || 0; break;
    }
    if (total > 0) {
      line.percentage = (line.value / total) * 100;
    }
  }

  updateFromPercentage(line: VentilationLineForm, level: string): void {
    let total = 0;
    switch (level) {
      case 'L1': total = this.selectedL0Data?.valueL0 || 0; break;
      case 'L2': total = this.selectedL0DataL2?.valueL0 || 0; break;
      case 'L3': total = this.selectedL0DataL3?.valueL0 || 0; break;
    }
    if (total > 0) {
      line.value = (line.percentage / 100) * total;
    }
  }

  removeLine(lines: any[], index: number): void {
    lines.splice(index, 1);
  }

  saveDraft(level: string): void {
    this.toastr.info(`Brouillon ${level} enregistré`, 'Sauvegarde');
  }

  goBack(): void {
    this.router.navigate(['/pages/referentials/campaigns']);
  }

  formatNumber(value: number): string {
    if (value === null || value === undefined) return '0,00';
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'VALIDATED': return 'status-validated';
      case 'SUBMITTED': return 'status-submitted';
      case 'DRAFT': return 'status-draft';
      case 'REJECTED': return 'status-rejected';
      default: return 'status-draft';
    }
  }

  getGlobalStatusClass(): string {
    const hasValidated = this.activityDataList.some(d => d.status === 'VALIDATED');
    const hasDraft = this.activityDataList.some(d => d.status === 'DRAFT');
    
    if (hasValidated && !hasDraft) return 'status-validated';
    if (hasDraft) return 'status-draft';
    return 'status-submitted';
  }

  getGlobalStatusLabel(): string {
    const hasValidated = this.activityDataList.some(d => d.status === 'VALIDATED');
    const hasDraft = this.activityDataList.some(d => d.status === 'DRAFT');
    
    if (hasValidated && !hasDraft) return 'Validé';
    if (hasDraft) return 'Brouillon';
    return 'Soumis';
  }
}
