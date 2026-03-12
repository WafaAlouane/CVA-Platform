import { Component, OnInit } from '@angular/core';
import { IpccSector } from '../../../@core/models/ipcc-sector.model';
import { ActivitySector } from '../../../@core/models/activity-sector.model';
import { IpccSectorService } from '../../../@core/services/domain/ipcc-sector.service';
import { ActivitySectorService } from '../../../@core/services/domain/activity-sector.service';
import { NbToastrService } from '@nebular/theme';

/**
 * Combined Sectors component displaying both sector types:
 * - IPCC/GIEC sectors: 5 UNFCCC regulatory categories for Flux classification
 * - Activity sectors: 5 economic/usage sectors for L2 ventilation
 */
@Component({
  selector: 'ngx-sectors',
  templateUrl: './sectors.component.html',
  styleUrls: ['./sectors.component.scss']
})
export class SectorsComponent implements OnInit {
  // IPCC Sectors (read-only, seeded from backend)
  ipccSectors: IpccSector[] = [];
  loadingIpcc = false;

  // Activity Sectors (editable)
  activitySectors: ActivitySector[] = [];
  loadingActivity = false;
  showActivityForm = false;
  editingActivityId: number | null = null;
  activityFormData: Partial<ActivitySector> = {};

  constructor(
    private ipccSectorService: IpccSectorService,
    private activitySectorService: ActivitySectorService,
    private toastrService: NbToastrService
  ) {}

  ngOnInit(): void {
    this.loadIpccSectors();
    this.loadActivitySectors();
  }

  // === IPCC Sectors ===
  loadIpccSectors(): void {
    this.loadingIpcc = true;
    this.ipccSectorService.findAll().subscribe({
      next: (data) => {
        this.ipccSectors = data;
        this.loadingIpcc = false;
      },
      error: (error) => {
        this.toastrService.danger(error.message, 'Erreur');
        this.loadingIpcc = false;
      }
    });
  }

  // === Activity Sectors ===
  loadActivitySectors(): void {
    this.loadingActivity = true;
    this.activitySectorService.findAll().subscribe({
      next: (data) => {
        this.activitySectors = data;
        this.loadingActivity = false;
      },
      error: (error) => {
        this.toastrService.danger(error.message, 'Erreur');
        this.loadingActivity = false;
      }
    });
  }

  openActivityForm(sector?: ActivitySector): void {
    if (sector) {
      this.editingActivityId = sector.id;
      this.activityFormData = { ...sector };
    } else {
      this.editingActivityId = null;
      this.activityFormData = { code: '', name: '', description: '' };
    }
    this.showActivityForm = true;
  }

  closeActivityForm(): void {
    this.showActivityForm = false;
    this.editingActivityId = null;
    this.activityFormData = {};
  }

  saveActivity(): void {
    if (this.editingActivityId) {
      this.activitySectorService.update(this.editingActivityId, this.activityFormData as ActivitySector).subscribe({
        next: () => {
          this.toastrService.success('Secteur d\'activité mis à jour', 'Succès');
          this.closeActivityForm();
          this.loadActivitySectors();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    } else {
      this.activitySectorService.create(this.activityFormData as ActivitySector).subscribe({
        next: () => {
          this.toastrService.success('Secteur d\'activité créé', 'Succès');
          this.closeActivityForm();
          this.loadActivitySectors();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    }
  }

  deleteActivity(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce secteur d\'activité ?')) {
      this.activitySectorService.delete(id).subscribe({
        next: () => {
          this.toastrService.success('Secteur d\'activité supprimé', 'Succès');
          this.loadActivitySectors();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    }
  }
}
