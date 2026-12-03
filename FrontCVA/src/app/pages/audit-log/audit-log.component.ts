import { Component, OnInit } from '@angular/core';
import { NbToastrService } from '@nebular/theme';
import { AuditLog, AuditAction } from '../../@core/models/audit-log.model';
import { AuditLogService } from '../../@core/services/domain/audit-log.service';

@Component({
  selector: 'ngx-audit-log',
  templateUrl: './audit-log.component.html',
  styleUrls: ['./audit-log.component.scss'],
})
export class AuditLogComponent implements OnInit {
  logs: AuditLog[] = [];
  loading = false;
  currentPage = 0;
  pageSize = 30;
  totalPages = 0;
  totalElements = 0;

  selectedEntityType = '';
  selectedAction = '';

  entityTypes = ['ActivityData', 'Campaign', 'User'];
  actions = Object.values(AuditAction);

  constructor(
    private auditLogService: AuditLogService,
    private toastr: NbToastrService,
  ) {}

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading = true;
    this.auditLogService.getAll(
      this.currentPage,
      this.pageSize,
      this.selectedEntityType || undefined,
      this.selectedAction || undefined,
    ).subscribe({
      next: (response) => {
        this.logs = response.content;
        this.totalPages = response.totalPages;
        this.totalElements = response.totalElements;
        this.loading = false;
      },
      error: () => {
        this.toastr.danger('Erreur lors du chargement', 'Erreur');
        this.loading = false;
      },
    });
  }

  applyFilters(): void {
    this.currentPage = 0;
    this.loadLogs();
  }

  resetFilters(): void {
    this.selectedEntityType = '';
    this.selectedAction = '';
    this.currentPage = 0;
    this.loadLogs();
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.loadLogs();
  }

  getActionStatus(action: string): string {
    const map: Record<string, string> = {
      CREATE:        'success',
      UPDATE:        'info',
      DELETE:        'danger',
      STATUS_CHANGE: 'warning',
      SUBMIT:        'primary',
      VALIDATE:      'success',
      REJECT:        'danger',
    };
    return map[action] ?? 'basic';
  }
}
