import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';
import { NbToastrService } from '@nebular/theme';
import {
  ActivityData,
  DataMethod,
  DataStatus,
  VentilationDimension,
  VentilationLine,
  GOUVERNORATS,
  SECTEURS_ACTIVITE,
  TECHNOLOGIES,
  UNITES,
  METHODES_L0
} from '../../../@core/models/activity-data.model';
import { ActivityDataService } from '../../../@core/services/domain/activity-data.service';
import { ExportService } from '../../../@core/services/domain/export.service';
import { CampaignService } from '../../../@core/services/domain/campaign.service';
import { FluxService } from '../../../@core/services/domain/flux.service';
import { TerritoryService } from '../../../@core/services/domain/territory.service';
import { ActivitySectorService } from '../../../@core/services/domain/activity-sector.service';
import { TechnologyService } from '../../../@core/services/domain/technology.service';
import { AuthService } from '../../../@core/services/technical/auth.service';
import { LoginResponse, UserRole } from '../../../@core/models/user.model';
import { Campaign } from '../../../@core/models/campaign.model';
import { Flux } from '../../../@core/models/flux.model';

@Component({
  selector: 'ngx-activity-data-form',
  templateUrl: './activity-data-form.component.html',
  styleUrls: ['./activity-data-form.component.scss']
})
export class ActivityDataFormComponent implements OnInit {
  campaignId: number;
  campaign: Campaign;
  loading = false;
  highlightedId: number | null = null;

  currentUser: LoginResponse | null = null;
  DataStatus = DataStatus;
  UserRole = UserRole;

  // Workflow modals
  showRejectModal = false;
  showValidateModal = false;
  selectedItem: ActivityData | null = null;
  rejectComment = '';
  validateComment = '';
  processingAction = false;

  fluxList: Flux[] = [];
  selectedFlux: Flux;
  existingData: ActivityData[] = [];

  // Modèles de données constantes
  methods = METHODES_L0;
  units = UNITES;
  // Loaded from APIs
  gouvernorats: any[] = [];
  secteursActivite: any[] = [];
  technologies: any[] = [];

  // Objet principal
  activityData: ActivityData = {
    campaignId: 0,
    fluxId: 0,
    valueL0: 0,
    unit: 'm³',
    method: DataMethod.PRODUCTION,
    status: DataStatus.DRAFT,
    ventilations: []
  };

  // Liste de travail pour les onglets
  l1Lines: VentilationLine[] = [];
  l2Lines: VentilationLine[] = [];
  l3Lines: VentilationLine[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private activityDataService: ActivityDataService,
    private exportService: ExportService,
    private campaignService: CampaignService,
    private fluxService: FluxService,
    private territoryService: TerritoryService,
    private activitySectorService: ActivitySectorService,
    private technologyService: TechnologyService,
    private authService: AuthService,
    private toastrService: NbToastrService
  ) {}

  exportCsv(): void {
    this.exportService.exportCsv(this.campaignId);
  }

  exportPdf(): void {
    this.exportService.exportPdf(this.campaignId);
  }

  ngOnInit(): void {
    this.currentUser = this.authService.currentUserValue;
    const id = this.route.snapshot.paramMap.get('id');
    const highlight = this.route.snapshot.queryParamMap.get('highlight');
    this.highlightedId = highlight ? +highlight : null;
    if (id) {
      this.campaignId = +id;
      this.activityData.campaignId = this.campaignId;
      this.loadInitialData();
    } else {
      this.toastrService.danger('Aucune campagne sélectionnée', 'Erreur');
      this.router.navigate(['/pages/referentials/campaigns']);
    }
  }

  loadInitialData(): void {
    this.loading = true;
    
    // Charger la campagne
    this.campaignService.findById(this.campaignId).subscribe(c => {
      this.campaign = c;
    });

    // Charger les flux L0 disponibles
    this.fluxService.findAll().subscribe({
      next: (data) => {
        this.fluxList = data;
        this.loading = false;
      },
      error: (error) => {
        this.toastrService.danger('Erreur de chargement des flux', 'Erreur');
        this.loading = false;
      }
    });

    // Charger les données d'activité déjà existantes pour cette campagne
    this.activityDataService.findByCampaignId(this.campaignId).subscribe({
      next: (response) => {
        this.existingData = response.content;
        if (this.highlightedId) {
          setTimeout(() => this.scrollToHighlighted());
        }
      }
    });

    // Referentials
    this.territoryService.getRegions().subscribe({
      next: (t) => this.gouvernorats = t,
      error: () => this.gouvernorats = []
    });
    this.activitySectorService.findAll().subscribe({
       next: (s) => this.secteursActivite = s,
       error: () => this.secteursActivite = []
    });
    this.technologyService.findAll().subscribe({
       next: (t) => this.technologies = t,
       error: () => this.technologies = []
    });
  }

  onFluxChange(): void {
    this.selectedFlux = this.fluxList.find(f => f.id === this.activityData.fluxId);
    if (!this.selectedFlux) return;

    // Vérifier s'il y a déjà des données enregistrées pour ce flux précis
    const existing = this.existingData.find(d => d.fluxId === this.activityData.fluxId);

    if (existing) {
      this.toastrService.info('Des données ont été trouvées pour ce flux. Chargement...', 'Info');
      
      this.activityData.id = existing.id;
      this.activityData.valueL0 = existing.valueL0;
      this.activityData.unit = existing.unit;
      this.activityData.method = existing.method;
      this.activityData.description = existing.description;
      this.activityData.source = existing.source;
      this.activityData.status = existing.status;
      this.activityData.comment = existing.comment;

      // Remplir les onglets
      this.l1Lines = (existing.ventilations || []).filter(v => v.dimension === VentilationDimension.TERRITORY);
      this.l2Lines = (existing.ventilations || []).filter(v => v.dimension === VentilationDimension.SECTOR);
      this.l3Lines = (existing.ventilations || []).filter(v => v.dimension === VentilationDimension.TECHNOLOGY);
    } else {
      // Nouveau flux vierge
      this.activityData.id = undefined;
      this.activityData.valueL0 = 0;
      this.activityData.unit = this.selectedFlux.unit;
      this.activityData.method = DataMethod.PRODUCTION;
      this.activityData.description = '';
      this.activityData.source = '';
      this.activityData.status = DataStatus.DRAFT;
      this.activityData.comment = '';
      
      this.l1Lines = [];
      this.l2Lines = [];
      this.l3Lines = [];
    }
  }

  submitL0(): void {
    if (!this.activityData.fluxId || !this.activityData.valueL0) {
      this.toastrService.warning('Remplissez les champs obligatoires.', 'Attention');
      return;
    }
    this.toastrService.success('Données L0 sauvegardées en brouillon.', 'Succès');
    // Initialiser les ventilations par défaut si vides
    if (this.l1Lines.length === 0) {
      this.l1Lines.push(this.createEmptyVentilation(VentilationDimension.TERRITORY));
    }
    if (this.l2Lines.length === 0) {
      this.l2Lines.push(this.createEmptyVentilation(VentilationDimension.SECTOR));
    }
    if (this.l3Lines.length === 0) {
      this.l3Lines.push(this.createEmptyVentilation(VentilationDimension.TECHNOLOGY));
    }
  }

  // --- GESTION DES VENTILATIONS (COMMUNE) ---

  createEmptyVentilation(dim: VentilationDimension): VentilationLine {
    return {
      dimension: dim,
      value: 0,
      percentage: 0
    };
  }

  addL1(): void { this.l1Lines.push(this.createEmptyVentilation(VentilationDimension.TERRITORY)); }
  addL2(): void { this.l2Lines.push(this.createEmptyVentilation(VentilationDimension.SECTOR)); }
  addL3(): void { this.l3Lines.push(this.createEmptyVentilation(VentilationDimension.TECHNOLOGY)); }

  removeLine(list: any[], index: number): void {
    list.splice(index, 1);
  }

  updateQuantityFromPercentage(line: VentilationLine): void {
    if (line.percentage && this.activityData.valueL0 > 0) {
      line.value = (this.activityData.valueL0 * line.percentage) / 100;
      line.value = +(line.value.toFixed(2));
    }
  }

  updatePercentageFromQuantity(line: VentilationLine): void {
    if (line.value !== undefined && this.activityData.valueL0 > 0) {
      line.percentage = (line.value / this.activityData.valueL0) * 100;
      line.percentage = +(line.percentage.toFixed(1));
    }
  }

  getTotalVentilated(lines: VentilationLine[]): number {
    return lines.reduce((sum, line) => sum + (line.value || 0), 0);
  }

  getVentilatedPercentage(lines: VentilationLine[]): number {
    if (this.activityData.valueL0 <= 0) return 0;
    return (this.getTotalVentilated(lines) / this.activityData.valueL0) * 100;
  }

  autoBalance(lines: VentilationLine[]): void {
    if (lines.length === 0 || this.activityData.valueL0 <= 0) return;
    
    const currentTotal = this.getTotalVentilated(lines);
    const difference = this.activityData.valueL0 - currentTotal;
    
    if (Math.abs(difference) < 0.01) return;

    for (let line of lines) {
      const currentQuantity = line.value || 0;
      const share = currentTotal > 0 ? (currentQuantity / currentTotal) * difference : (difference / lines.length);
      line.value = +(currentQuantity + share).toFixed(2);
      this.updatePercentageFromQuantity(line);
    }
    this.toastrService.info('Équilibrage automatique appliqué.', 'Info');
  }

  // --- WORKFLOW DE VALIDATION ---

  trackByActivityDataId(_index: number, item: ActivityData): number | undefined {
    return item.id;
  }

  private scrollToHighlighted(): void {
    const el = document.getElementById('activity-data-row-' + this.highlightedId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  canSubmit(item: ActivityData): boolean {
    return item.status === DataStatus.DRAFT
      && item.createdById === this.currentUser?.id
      && [UserRole.ACTOR_A, UserRole.SUPERADMIN, UserRole.PFN].includes(this.currentUser?.role as UserRole);
  }

  canValidate(item: ActivityData): boolean {
    return item.status === DataStatus.SUBMITTED
      && [UserRole.PFS, UserRole.PFN, UserRole.SUPERADMIN].includes(this.currentUser?.role as UserRole);
  }

  submitItem(item: ActivityData): void {
    this.processingAction = true;
    this.activityDataService.submit(item.id!).subscribe({
      next: (updated) => {
        const idx = this.existingData.findIndex(d => d.id === item.id);
        if (idx >= 0) this.existingData[idx] = updated;
        if (this.activityData.id === item.id) this.activityData.status = updated.status;
        this.toastrService.success('Données soumises avec succès', 'Succès');
        this.processingAction = false;
      },
      error: (err) => {
        this.toastrService.danger(err.error?.message || 'Erreur lors de la soumission', 'Erreur');
        this.processingAction = false;
      }
    });
  }

  openValidateModal(item: ActivityData): void {
    this.selectedItem = item;
    this.validateComment = '';
    this.showValidateModal = true;
  }

  closeValidateModal(): void {
    this.showValidateModal = false;
    this.selectedItem = null;
  }

  confirmValidate(): void {
    if (!this.selectedItem) return;
    this.processingAction = true;
    this.activityDataService.validate(this.selectedItem.id!, this.validateComment).subscribe({
      next: (updated) => {
        const idx = this.existingData.findIndex(d => d.id === this.selectedItem!.id);
        if (idx >= 0) this.existingData[idx] = updated;
        this.toastrService.success('Données validées', 'Succès');
        this.processingAction = false;
        this.closeValidateModal();
      },
      error: (err) => {
        this.toastrService.danger(err.error?.message || 'Erreur lors de la validation', 'Erreur');
        this.processingAction = false;
      }
    });
  }

  openRejectModal(item: ActivityData): void {
    this.selectedItem = item;
    this.rejectComment = '';
    this.showRejectModal = true;
  }

  closeRejectModal(): void {
    this.showRejectModal = false;
    this.selectedItem = null;
  }

  confirmReject(): void {
    if (!this.selectedItem || !this.rejectComment.trim()) return;
    this.processingAction = true;
    this.activityDataService.reject(this.selectedItem.id!, this.rejectComment).subscribe({
      next: (updated) => {
        const idx = this.existingData.findIndex(d => d.id === this.selectedItem!.id);
        if (idx >= 0) this.existingData[idx] = updated;
        this.toastrService.warning('Données rejetées', 'Rejet');
        this.processingAction = false;
        this.closeRejectModal();
      },
      error: (err) => {
        this.toastrService.danger(err.error?.message || 'Erreur lors du rejet', 'Erreur');
        this.processingAction = false;
      }
    });
  }

  submitCurrentData(): void {
    if (!this.activityData.id) {
      this.toastrService.warning('Sauvegardez d\'abord le brouillon avant de soumettre', 'Attention');
      return;
    }
    if (this.activityData.status !== DataStatus.DRAFT) {
      this.toastrService.warning('Seules les données en brouillon peuvent être soumises', 'Attention');
      return;
    }
    this.submitItem(this.activityData as ActivityData);
  }

  getStatusLabel(status: DataStatus | undefined): string {
    const labels: Record<string, string> = {
      DRAFT: 'Brouillon',
      SUBMITTED: 'Soumis',
      VALIDATED: 'Validé',
      REJECTED: 'Rejeté'
    };
    return labels[status as string] || (status as string);
  }

  // --- SOUMISSION GLOBALE ---

  saveAll(status: DataStatus = DataStatus.DRAFT): void {
    this.loading = true;
    
    // Regrouper toutes les ventilations pour l'objet memory local
    this.activityData.ventilations = [
      ...this.l1Lines,
      ...this.l2Lines,
      ...this.l3Lines
    ];
    this.activityData.status = status;

    const saveRequest = this.activityData.id
      ? this.activityDataService.update(this.activityData.id, this.activityData)
      : this.activityDataService.create(this.activityData);

    saveRequest.pipe(
      switchMap((savedData) => {
        // Enregistrer les dimensions L1, L2, L3, L4 séparément
        const ops = [];
        
        // Pour L1 on prépare les DTO avec la bonne propriété id
        if (this.l1Lines.length > 0) {
           ops.push(this.activityDataService.addVentilations(savedData.id, VentilationDimension.TERRITORY, this.l1Lines));
        } else {
           ops.push(this.activityDataService.addVentilations(savedData.id, VentilationDimension.TERRITORY, []));
        }

        if (this.l2Lines.length > 0) {
           ops.push(this.activityDataService.addVentilations(savedData.id, VentilationDimension.SECTOR, this.l2Lines));
        } else {
           ops.push(this.activityDataService.addVentilations(savedData.id, VentilationDimension.SECTOR, []));
        }

        if (this.l3Lines.length > 0) {
           ops.push(this.activityDataService.addVentilations(savedData.id, VentilationDimension.TECHNOLOGY, this.l3Lines));
        } else {
           ops.push(this.activityDataService.addVentilations(savedData.id, VentilationDimension.TECHNOLOGY, []));
        }

        return forkJoin(ops).pipe(map(() => savedData));
      })
    ).subscribe({
      next: (res) => {
        this.toastrService.success(`Données enregistrées (Statut: ${status}).`, 'Succès');
        this.loading = false;
        
        // Mettre à jour notre copie locale
        const idx = this.existingData.findIndex(d => d.fluxId === res.fluxId);
        if (idx >= 0) this.existingData[idx] = res;
        else this.existingData.push(res);
        
        this.activityData.id = res.id;

        if (status !== DataStatus.DRAFT) {
          this.router.navigate(['/pages/referentials/campaigns']);
        }
      },
      error: (err) => {
        // En cas de 409 Conflict, le message du backend
        const msg = err.status === 409 ? 'Conflit : Données déjà existantes pour ce flux.' : (err.message || 'Erreur lors de la sauvegarde.');
        this.toastrService.danger(msg, 'Erreur');
        this.loading = false;
      }
    });
  }

}
