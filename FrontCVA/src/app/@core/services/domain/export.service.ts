import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ExportService {
  private apiUrl = `${environment.apiUrl}/export`;

  constructor(private http: HttpClient) {}

  exportCsv(campaignId?: number): void {
    let params = new HttpParams();
    if (campaignId != null) params = params.set('campaignId', campaignId);

    this.http.get(`${this.apiUrl}/activity-data/csv`, { params, responseType: 'blob' })
      .subscribe(blob => this.triggerDownload(blob, 'cva-data.csv'));
  }

  exportPdf(campaignId?: number): void {
    let params = new HttpParams();
    if (campaignId != null) params = params.set('campaignId', campaignId);

    this.http.get(`${this.apiUrl}/activity-data/pdf`, { params, responseType: 'blob' })
      .subscribe(blob => this.triggerDownload(blob, 'rapport-cva.pdf'));
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
