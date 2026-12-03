export enum CampaignStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  VALIDATED = 'VALIDATED',
  REJECTED = 'REJECTED',
  OFFICIAL = 'OFFICIAL'
}

export interface Campaign {
  id: number;
  year: number;
  name: string;
  status?: CampaignStatus;
  description?: string;
  createdById?: number;
  createdByName?: string;
}
