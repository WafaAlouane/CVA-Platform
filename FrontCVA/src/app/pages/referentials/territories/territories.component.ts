import { Component, OnInit } from '@angular/core';
import { Territory, TerritoryType } from '../../../@core/models/territory.model';
import { TerritoryService } from '../../../@core/services/domain/territory.service';
import { NbToastrService } from '@nebular/theme';

/**
 * Component for displaying territories.
 * Territories are READ-ONLY - they are seeded from official CSV data.
 * No create/update/delete operations are available.
 */
@Component({
  selector: 'ngx-territories',
  templateUrl: './territories.component.html',
  styleUrls: ['./territories.component.scss']
})
export class TerritoriesComponent implements OnInit {
  territories: Territory[] = [];
  loading = false;
  selectedType: TerritoryType | null = null;
  territoryTypes = Object.values(TerritoryType);
  
  // Statistics
  totalCountries = 0;
  totalRegions = 0;
  totalCommunes = 0;

  constructor(
    private territoryService: TerritoryService,
    private toastrService: NbToastrService
  ) {}

  ngOnInit(): void {
    this.loadTerritories();
  }

  loadTerritories(): void {
    this.loading = true;
    this.territoryService.findAll(this.selectedType).subscribe({
      next: (data) => {
        this.territories = data;
        this.calculateStats();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading territories:', error);
        this.toastrService.danger('Erreur lors du chargement des territoires', 'Erreur');
        this.loading = false;
      }
    });
  }

  onTypeChange(type: TerritoryType | null): void {
    this.selectedType = type;
    this.loadTerritories();
  }

  calculateStats(): void {
    this.totalCountries = this.territories.filter(t => t.type === TerritoryType.COUNTRY).length;
    this.totalRegions = this.territories.filter(t => t.type === TerritoryType.REGION).length;
    this.totalCommunes = this.territories.filter(t => t.type === TerritoryType.COMMUNE).length;
  }

  formatNumber(value: number | undefined): string {
    if (value === undefined || value === null) return '-';
    return value.toLocaleString('fr-FR');
  }

  formatSuperficie(value: number | undefined): string {
    if (value === undefined || value === null) return '-';
    return value.toLocaleString('fr-FR') + ' km²';
  }

  getTypeLabel(type: TerritoryType): string {
    switch (type) {
      case TerritoryType.COUNTRY: return 'Pays';
      case TerritoryType.REGION: return 'Région';
      case TerritoryType.COMMUNE: return 'Commune';
      default: return type;
    }
  }

  getTypeStatus(type: TerritoryType): string {
    switch (type) {
      case TerritoryType.COUNTRY: return 'primary';
      case TerritoryType.REGION: return 'info';
      case TerritoryType.COMMUNE: return 'success';
      default: return 'basic';
    }
  }
}
