import { Component, OnInit } from '@angular/core';
import { User, UserRole } from '../../@core/models/user.model';
import { UserService } from '../../@core/services/domain/user.service';
import { NbToastrService } from '@nebular/theme';

@Component({
  selector: 'ngx-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss']
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  loading = false;

  // Edit modal state
  showEditModal = false;
  editingUser: Partial<User> = {};
  editingId: number | null = null;
  savingUser = false;

  roles = Object.values(UserRole);

  constructor(
    private userService: UserService,
    private toastr: NbToastrService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.userService.getAll().subscribe({
      next: (data) => {
        this.users = data;
        this.loading = false;
      },
      error: (err) => {
        this.toastr.danger(err.message || 'Erreur lors du chargement', 'Erreur');
        this.loading = false;
      }
    });
  }

  openEdit(user: User): void {
    this.editingId = user.id;
    this.editingUser = {
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
      active: user.active,
    };
    this.showEditModal = true;
  }

  closeEdit(): void {
    this.showEditModal = false;
    this.editingId = null;
    this.editingUser = {};
  }

  saveUser(): void {
    if (!this.editingId) return;
    this.savingUser = true;
    this.userService.update(this.editingId, this.editingUser).subscribe({
      next: () => {
        this.toastr.success('Utilisateur mis à jour', 'Succès');
        this.savingUser = false;
        this.closeEdit();
        this.loadUsers();
      },
      error: (err) => {
        this.toastr.danger(err.message || 'Erreur lors de la mise à jour', 'Erreur');
        this.savingUser = false;
      }
    });
  }

  toggleActive(user: User): void {
    this.userService.toggleActive(user.id).subscribe({
      next: (updated) => {
        const idx = this.users.findIndex(u => u.id === user.id);
        if (idx !== -1) this.users[idx] = updated;
        this.toastr.success(
          updated.active ? 'Compte activé' : 'Compte désactivé',
          'Succès'
        );
      },
      error: (err) => this.toastr.danger(err.message || 'Erreur', 'Erreur')
    });
  }

  getRoleBadgeClass(role: string): string {
    const map: Record<string, string> = {
      ADMIN: 'badge-admin',
      PFN:   'badge-pfn',
      PFS:   'badge-pfs',
      ACTOR: 'badge-actor',
    };
    return map[role] || 'badge-default';
  }
}
