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
  territories: any[] = [];
  filteredTerritories: any[] = [];
  loading = false;
  selectedType: TerritoryType | null = null;
  territoryTypes = Object.values(TerritoryType);
  
  // Statistics
  totalCountries = 1;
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
    this.territoryService.getTerritoriesFromCsv().subscribe({
      next: (data) => {
        // Mapped CSV regions with their children (communes)
        this.territories = data.map(region => ({ ...region, expanded: false }));
        this.applyFilter();
        this.calculateStats();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading territories from CSV:', error);
        this.toastrService.danger('Erreur lors du chargement des territoires CSV', 'Erreur');
        this.loading = false;
      }
    });
  }

  onTypeChange(type: TerritoryType | null): void {
    this.selectedType = type;
    this.applyFilter();
  }

  applyFilter(): void {
    if (!this.selectedType || this.selectedType === TerritoryType.REGION) {
      this.filteredTerritories = this.territories;
    } else if (this.selectedType === TerritoryType.COMMUNE) {
      this.filteredTerritories = this.territories.filter(r => r.children && r.children.length > 0);
    } else {
      this.filteredTerritories = []; 
    }
  }

  isCountryVisible(): boolean {
    return !this.selectedType || this.selectedType === TerritoryType.COUNTRY;
  }

  toggleRegion(region: any): void {
    region.expanded = !region.expanded;
  }

  calculateStats(): void {
    this.totalRegions = this.territories.length;
    this.totalCommunes = this.territories.reduce((sum, r) => sum + (r.children ? r.children.length : 0), 0);
  }

  formatNumber(value: number | string | undefined): string {
    if (value === undefined || value === null) return '-';
    const num = Number(value);
    if (isNaN(num)) return '-';
    return num.toLocaleString('fr-FR');
  }

  formatSuperficie(value: number | string | undefined, unite: string = 'km²'): string {
    if (value === undefined || value === null) return '-';
    const num = Number(value);
    if (isNaN(num)) return '-';
    return `${num.toLocaleString('fr-FR')} ${unite === 'km2' ? 'km²' : unite}`;
  }

  getTypeLabel(type: string | TerritoryType): string {
    switch (type) {
      case TerritoryType.COUNTRY:
      case 'Pays': return 'Pays';
      case TerritoryType.REGION: 
      case 'Région': return 'Région';
      case TerritoryType.COMMUNE:
      case 'Commune': return 'Commune';
      default: return type as string;
    }
  }

  getTypeStatus(type: string | TerritoryType): string {
    switch (type) {
      case TerritoryType.COUNTRY:
      case 'Pays': return 'primary';
      case TerritoryType.REGION:
      case 'Région': return 'info';
      case TerritoryType.COMMUNE:
      case 'Commune': return 'success';
      default: return 'basic';
    }
  }
}
