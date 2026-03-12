import { Component, OnInit } from '@angular/core';
import { Technology } from '../../../@core/models/technology.model';
import { IpccSector } from '../../../@core/models/ipcc-sector.model';
import { TechnologyService } from '../../../@core/services/domain/technology.service';
import { IpccSectorService } from '../../../@core/services/domain/ipcc-sector.service';
import { NbToastrService } from '@nebular/theme';

@Component({
  selector: 'ngx-technologies',
  templateUrl: './technologies.component.html',
  styleUrls: ['./technologies.component.scss']
})
export class TechnologiesComponent implements OnInit {
  technologies: Technology[] = [];
  sectors: IpccSector[] = [];
  loading = false;
  showForm = false;
  editingId: number | null = null;
  formData: Partial<Technology> = {};

  constructor(
    private technologyService: TechnologyService,
    private ipccSectorService: IpccSectorService,
    private toastrService: NbToastrService
  ) {}

  ngOnInit(): void {
    this.loadSectors();
    this.loadTechnologies();
  }

  loadSectors(): void {
    this.ipccSectorService.findAll().subscribe({
      next: (data) => this.sectors = data,
      error: (error) => this.toastrService.danger(error.message, 'Erreur')
    });
  }

  loadTechnologies(): void {
    this.loading = true;
    this.technologyService.findAll().subscribe({
      next: (data) => {
        this.technologies = data;
        this.loading = false;
      },
      error: (error) => {
        this.toastrService.danger(error.message, 'Erreur');
        this.loading = false;
      }
    });
  }

  openForm(tech?: Technology): void {
    if (tech) {
      this.editingId = tech.id;
      this.formData = { ...tech };
    } else {
      this.editingId = null;
      this.formData = { code: '', name: '', description: '', sectorId: null };
    }
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
    this.formData = {};
  }

  save(): void {
    if (this.editingId) {
      this.technologyService.update(this.editingId, this.formData as Technology).subscribe({
        next: () => {
          this.toastrService.success('Technologie mise à jour', 'Succès');
          this.closeForm();
          this.loadTechnologies();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    } else {
      this.technologyService.create(this.formData as Technology).subscribe({
        next: () => {
          this.toastrService.success('Technologie créée', 'Succès');
          this.closeForm();
          this.loadTechnologies();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    }
  }

  delete(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette technologie ?')) {
      this.technologyService.delete(id).subscribe({
        next: () => {
          this.toastrService.success('Technologie supprimée', 'Succès');
          this.loadTechnologies();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    }
  }

  getSectorName(sectorId: number): string {
    const sector = this.sectors.find(s => s.id === sectorId);
    return sector ? (sector.nameFr || sector.name) : '-';
  }
}
