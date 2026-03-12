import { Component, OnInit } from '@angular/core';
import { Campaign, CampaignStatus } from '../../../@core/models/campaign.model';
import { CampaignService } from '../../../@core/services/domain/campaign.service';
import { NbToastrService } from '@nebular/theme';

@Component({
  selector: 'ngx-campaigns',
  templateUrl: './campaigns.component.html',
  styleUrls: ['./campaigns.component.scss']
})
export class CampaignsComponent implements OnInit {
  campaigns: Campaign[] = [];
  loading = false;
  showForm = false;
  editingId: number | null = null;
  formData: Partial<Campaign> = {};

  CampaignStatus = CampaignStatus; // expose enum to template
  statuses = Object.values(CampaignStatus);

  constructor(
    private campaignService: CampaignService,
    private toastrService: NbToastrService
  ) {}

  ngOnInit(): void {
    this.loadCampaigns();
  }

  loadCampaigns(): void {
    this.loading = true;
    this.campaignService.findAll().subscribe({
      next: (data) => {
        this.campaigns = data;
        this.loading = false;
      },
      error: (error) => {
        this.toastrService.danger(error.message, 'Erreur');
        this.loading = false;
      }
    });
  }

  openForm(campaign?: Campaign): void {
    if (campaign) {
      this.editingId = campaign.id;
      this.formData = { ...campaign };
    } else {
      this.editingId = null;
      this.formData = { year: new Date().getFullYear(), name: '', status: CampaignStatus.DRAFT, description: '' };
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
      this.campaignService.update(this.editingId, this.formData as Campaign).subscribe({
        next: () => {
          this.toastrService.success('Campagne mise à jour', 'Succès');
          this.closeForm();
          this.loadCampaigns();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    } else {
      this.campaignService.create(this.formData as Campaign).subscribe({
        next: () => {
          this.toastrService.success('Campagne créée', 'Succès');
          this.closeForm();
          this.loadCampaigns();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    }
  }

  delete(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette campagne ?')) {
      this.campaignService.delete(id).subscribe({
        next: () => {
          this.toastrService.success('Campagne supprimée', 'Succès');
          this.loadCampaigns();
        },
        error: (error) => this.toastrService.danger(error.message, 'Erreur')
      });
    }
  }

  getStatusClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      DRAFT: 'warning',
      SUBMITTED: 'info',
      UNDER_REVIEW: 'primary',
      VALIDATED: 'success',
      REJECTED: 'danger',
      OFFICIAL: 'success'
    };
    return statusMap[status] || 'basic';
  }
}
