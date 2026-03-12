import { Component, OnInit } from '@angular/core';
import { Flux } from '../../../@core/models/flux.model';
import { IpccSector } from '../../../@core/models/ipcc-sector.model';
import { FluxService } from '../../../@core/services/domain/flux.service';
import { IpccSectorService } from '../../../@core/services/domain/ipcc-sector.service';
import { NbDialogService, NbToastrService } from '@nebular/theme';

@Component({
  selector: 'ngx-flux',
  templateUrl: './flux.component.html',
  styleUrls: ['./flux.component.scss']
})
export class FluxComponent implements OnInit {
  fluxList: Flux[] = [];
  ipccSectors: IpccSector[] = [];
  loading = false;
  showForm = false;
  editingId: number | null = null;
  formData: Partial<Flux> = this.getEmptyForm();

  constructor(
    private fluxService: FluxService,
    private ipccSectorService: IpccSectorService,
    private toastrService: NbToastrService,
    private dialogService: NbDialogService
  ) {}

  ngOnInit(): void {
    this.loadFlux();
    this.loadIpccSectors();
  }

  loadFlux(): void {
    this.loading = true;
    this.fluxService.findAll().subscribe({
      next: (data) => {
        this.fluxList = data;
        this.loading = false;
      },
      error: (error) => {
        this.toastrService.danger(error.message || 'Erreur lors du chargement', 'Erreur');
        this.loading = false;
      }
    });
  }

  loadIpccSectors(): void {
    this.ipccSectorService.findActive().subscribe({
      next: (data) => {
        this.ipccSectors = data;
      },
      error: (error) => {
        console.error('Error loading IPCC sectors', error);
        this.toastrService.warning('Impossible de charger les secteurs IPCC', 'Attention');
      }
    });
  }

  openForm(flux?: Flux): void {
    if (flux) {
      this.editingId = flux.id;
      this.formData = { ...flux };
    } else {
      this.editingId = null;
      this.formData = this.getEmptyForm();
    }
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
    this.formData = this.getEmptyForm();
  }

  getEmptyForm(): Partial<Flux> {
    return {
      code: '',
      name: '',
      unit: '',
      description: '',
      ipccSectorId: undefined,
      requiresL1: false,
      requiresL2: false,
      requiresL3: false,
      requiresL4: false
    };
  }

  isFormValid(): boolean {
    return !!(
      this.formData.code?.trim() &&
      this.formData.name?.trim() &&
      this.formData.unit?.trim() &&
      this.formData.ipccSectorId
    );
  }

  save(): void {
    if (!this.isFormValid()) {
      this.toastrService.warning('Veuillez remplir tous les champs obligatoires', 'Attention');
      return;
    }

    if (this.editingId) {
      this.fluxService.update(this.editingId, this.formData as Flux).subscribe({
        next: () => {
          this.toastrService.success('Flux mis à jour avec succès', 'Succès');
          this.closeForm();
          this.loadFlux();
        },
        error: (error) => this.toastrService.danger(
          error.error?.message || error.message || 'Erreur lors de la mise à jour',
          'Erreur'
        )
      });
    } else {
      this.fluxService.create(this.formData as Flux).subscribe({
        next: () => {
          this.toastrService.success('Flux créé avec succès', 'Succès');
          this.closeForm();
          this.loadFlux();
        },
        error: (error) => this.toastrService.danger(
          error.error?.message || error.message || 'Erreur lors de la création',
          'Erreur'
        )
      });
    }
  }

  delete(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce flux ? Cette action est irréversible.')) {
      this.fluxService.delete(id).subscribe({
        next: () => {
          this.toastrService.success('Flux supprimé avec succès', 'Succès');
          this.loadFlux();
        },
        error: (error) => this.toastrService.danger(
          error.error?.message || error.message || 'Erreur lors de la suppression',
          'Erreur'
        )
      });
    }
  }
}
