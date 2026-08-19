import { Component, HostBinding, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { LeafletModule } from '@asymmetrik/ngx-leaflet';
import { NbCardModule, NbIconModule, NbSpinnerModule } from '@nebular/theme';
import * as L from 'leaflet';
import { forkJoin, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { SigService } from '../../@core/services/domain/sig.service';
import { SigTerritory } from '../../@core/models/sig.model';

const NO_DATA_COLOR = '#d9dde3';
const COLOR_LOW = '#cfe0ea';
const COLOR_HIGH = '#004577';
const BORDER_COLOR = '#ffffff';

const GEOJSON_URL = 'assets/geo/tunisia-regions.geojson';

/**
 * Alias explicites de translitteration entre territories.name (API) et adm2_name
 * (GeoJSON statique HDX), quand la normalisation (accents/casse/espaces) ne suffit
 * pas a faire matcher. Meme logique/donnees que l'ancien TerritoryBoundarySeeder cote backend.
 */
const NAME_ALIASES: Record<string, string> = {
  manouba: 'manubah', // territories.name="Manouba" (TN-14) <-> adm2_name="Manubah"
};

interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: Record<string, any>;
    geometry: any;
  }>;
}

/**
 * Page carte SIG : choroplethe des 24 gouvernorats, coloree selon le nombre de
 * declarations d'activite visibles pour l'utilisateur courant (RBAC applique
 * cote backend dans SigService). Les contours viennent d'un GeoJSON statique
 * (assets/geo/tunisia-regions.geojson) fusionne ici avec les valeurs de l'API
 * par nom de territoire normalise. Le detail par flux/unite (jamais somme entre
 * unites differentes) s'affiche dans le panneau lateral au clic sur une region.
 */
@Component({
  selector: 'ngx-sig-map',
  standalone: true,
  imports: [CommonModule, LeafletModule, NbCardModule, NbIconModule, NbSpinnerModule],
  templateUrl: './sig-map.component.html',
  styleUrls: ['./sig-map.component.scss'],
})
export class SigMapComponent implements OnInit, OnDestroy {
  @Input() compact = false;
  @Input() title?: string;

  @HostBinding('class.sig-map-compact-host')
  get isCompactHost(): boolean {
    return this.compact;
  }

  loading = true;
  error = false;
  territories: SigTerritory[] = [];
  selected: SigTerritory | null = null;

  legendSteps: { color: string; label: string }[] = [];

  sortColumn: 'name' | 'declarationCount' = 'name';
  sortDirection: 'asc' | 'desc' = 'asc';

  mapOptions = {
    layers: [
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      }),
    ],
    zoom: 7,
    center: L.latLng(34.0, 9.5), // centre approximatif de la Tunisie
  };

  private map: L.Map | null = null;
  private geoJsonLayer: L.GeoJSON | null = null;
  private geoJson: GeoJsonFeatureCollection | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private destroy$ = new Subject<void>();

  constructor(private sigService: SigService, private http: HttpClient) {}

  ngOnInit(): void {
    forkJoin({
      territories: this.sigService.getTerritories(),
      geoJson: this.http.get<GeoJsonFeatureCollection>(GEOJSON_URL),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ territories, geoJson }) => {
          this.territories = territories;
          this.geoJson = geoJson;
          this.loading = false;
          this.buildLegend();
          this.renderLayer();
        },
        error: () => {
          this.loading = false;
          this.error = true;
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.resizeObserver?.disconnect();
  }

  onMapReady(map: L.Map): void {
    this.map = map;
    this.renderLayer();

    // En mode compact, la carte s'etire (flex/grid) pour occuper la hauteur
    // disponible une fois le layout de la page stabilise : Leaflet ne le
    // detecte pas tout seul et garde des tuiles manquantes tant qu'on ne
    // recalcule pas sa taille via invalidateSize().
    if (this.compact) {
      this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize());
      this.resizeObserver.observe(map.getContainer());
    }
  }

  closeDetail(): void {
    this.selected = null;
  }

  selectTerritory(territory: SigTerritory): void {
    this.selected = territory;
  }

  toggleSort(column: 'name' | 'declarationCount'): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
  }

  get sortedTerritories(): SigTerritory[] {
    const direction = this.sortDirection === 'asc' ? 1 : -1;
    return this.territories
      .filter((t) => t.declarationCount > 0)
      .sort((a, b) => {
        if (this.sortColumn === 'name') {
          return a.name.localeCompare(b.name) * direction;
        }
        return (a.declarationCount - b.declarationCount) * direction;
      });
  }

  get topTerritories(): SigTerritory[] {
    return [...this.territories]
      .sort((a, b) => b.declarationCount - a.declarationCount)
      .slice(0, 3);
  }

  get bottomTerritories(): SigTerritory[] {
    return [...this.territories]
      .sort((a, b) => a.declarationCount - b.declarationCount)
      .slice(0, 3);
  }

  private get maxDeclarationCount(): number {
    return this.territories.reduce((max, t) => Math.max(max, t.declarationCount), 0);
  }

  private buildLegend(): void {
    const max = this.maxDeclarationCount;
    this.legendSteps = [{ color: NO_DATA_COLOR, label: 'Aucune déclaration visible' }];

    if (max > 0) {
      const stepCount = Math.min(4, max);
      for (let i = 1; i <= stepCount; i++) {
        const ratio = i / stepCount;
        const upTo = Math.round((max * i) / stepCount);
        const from = i === 1 ? 1 : Math.round((max * (i - 1)) / stepCount) + 1;
        this.legendSteps.push({
          color: this.interpolateColor(ratio),
          label: from === upTo ? `${from} déclaration(s)` : `${from} – ${upTo} déclarations`,
        });
      }
    }
  }

  private renderLayer(): void {
    if (!this.map || !this.geoJson || this.territories.length === 0) {
      return;
    }

    if (this.geoJsonLayer) {
      this.map.removeLayer(this.geoJsonLayer);
    }

    const max = this.maxDeclarationCount;

    this.geoJsonLayer = L.geoJSON(this.geoJson as any, {
      style: (feature) => {
        const territory = this.findTerritory(feature);
        const count = territory?.declarationCount ?? 0;
        return {
          fillColor: !territory || count === 0 ? NO_DATA_COLOR : this.interpolateColor(max > 0 ? count / max : 0),
          weight: 1,
          color: BORDER_COLOR,
          fillOpacity: 0.85,
        };
      },
      onEachFeature: (feature, layer) => {
        const territory = this.findTerritory(feature);
        if (!territory) return;

        layer.bindTooltip(
          `<strong>${territory.name}</strong><br>${territory.declarationCount} déclaration(s) visible(s)`,
          { sticky: true }
        );

        layer.on('click', () => {
          if (!this.compact) {
            this.selectTerritory(territory);
          }
        });
        layer.on('mouseover', (e) => (e.target as L.Path).setStyle({ weight: 3 }));
        layer.on('mouseout', (e) => (e.target as L.Path).setStyle({ weight: 1 }));
      },
    }).addTo(this.map);
  }

  /**
   * Fait correspondre une feature GeoJSON (propriete adm2_name) a un territoire de
   * l'API (propriete name), par normalisation (minuscule, sans accents/espaces),
   * avec repli sur NAME_ALIASES pour les cas de translitteration divergente.
   */
  private findTerritory(feature: any): SigTerritory | undefined {
    const adm2Name: string | undefined = feature?.properties?.adm2_name;
    if (!adm2Name) return undefined;

    const normalizedFeatureName = this.normalize(adm2Name);
    return this.territories.find((t) => {
      const normalizedTerritoryName = this.normalize(t.name);
      return (
        normalizedTerritoryName === normalizedFeatureName ||
        NAME_ALIASES[normalizedTerritoryName] === normalizedFeatureName
      );
    });
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z]/g, '');
  }

  private interpolateColor(ratio: number): string {
    const from = this.hexToRgb(COLOR_LOW);
    const to = this.hexToRgb(COLOR_HIGH);
    const r = Math.round(from.r + (to.r - from.r) * ratio);
    const g = Math.round(from.g + (to.g - from.g) * ratio);
    const b = Math.round(from.b + (to.b - from.b) * ratio);
    return `rgb(${r}, ${g}, ${b})`;
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } {
    const parsed = hex.replace('#', '');
    return {
      r: parseInt(parsed.substring(0, 2), 16),
      g: parseInt(parsed.substring(2, 4), 16),
      b: parseInt(parsed.substring(4, 6), 16),
    };
  }
}
