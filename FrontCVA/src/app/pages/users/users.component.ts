import { Component, OnInit } from '@angular/core';
import { User, UserRole, LoginResponse } from '../../@core/models/user.model';
import { UserService } from '../../@core/services/domain/user.service';
import { IpccSectorService } from '../../@core/services/domain/ipcc-sector.service';
import { AuthService } from '../../@core/services/technical/auth.service';
import { IpccSector } from '../../@core/models/ipcc-sector.model';
import { NbDialogService, NbToastrService } from '@nebular/theme';
import { ConfirmDialogComponent } from '../../@theme/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'ngx-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss']
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  loading = false;

  currentPage = 0;
  pageSize = 20;
  totalElements = 0;
  totalPages = 0;

  // Edit modal — champs plats pour que nb-select fonctionne correctement
  showEditModal = false;
  editingId: number | null = null;
  savingUser = false;
  editFirstName = '';
  editLastName  = '';
  editPhone     = '';
  editRole: string = UserRole.ACTOR_A;
  editActive    = true;

  roles = Object.values(UserRole);

  // Create modal
  currentUser: LoginResponse | null = null;
  showCreateModal = false;
  creatingUser = false;
  ipccSectors: IpccSector[] = [];
  newUserRole: string = UserRole.ACTOR_A;

  newUser: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    ipccSectorId?: number;
  } = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  };

  constructor(
    private userService: UserService,
    private ipccSectorService: IpccSectorService,
    private authService: AuthService,
    private toastr: NbToastrService,
    private dialogService: NbDialogService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
    this.currentUser = this.authService.currentUserValue;
    this.ipccSectorService.getAll().subscribe(s => this.ipccSectors = s);
  }

  loadUsers(): void {
    this.loading = true;
    this.userService.getAll(this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        this.users = response.content;
        this.totalElements = response.totalElements;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (err) => {
        this.toastr.danger(err.message || 'Erreur lors du chargement', 'Erreur');
        this.loading = false;
      }
    });
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.loadUsers();
  }

  // ---------------------------------------------------------------------------
  // Edit modal
  // ---------------------------------------------------------------------------

  openEdit(user: User): void {
    this.editingId    = user.id;
    this.editFirstName = user.firstName;
    this.editLastName  = user.lastName;
    this.editPhone     = user.phone || '';
    this.editRole      = user.role as string;
    this.editActive    = user.active;
    this.showEditModal = true;
  }

  closeEdit(): void {
    this.showEditModal = false;
    this.editingId = null;
  }

  saveUser(): void {
    if (!this.editingId) return;
    this.savingUser = true;
    this.userService.update(this.editingId, {
      firstName: this.editFirstName,
      lastName:  this.editLastName,
      phone:     this.editPhone,
      role:      this.editRole as UserRole,
      active:    this.editActive,
    }).subscribe({
      next: (updatedUser) => {
        const idx = this.users.findIndex(u => u.id === updatedUser.id);
        if (idx !== -1) this.users[idx] = updatedUser;
        this.toastr.success('Utilisateur mis à jour', 'Succès');
        this.savingUser = false;
        this.closeEdit();
      },
      error: (err) => {
        this.toastr.danger(err.message || 'Erreur lors de la mise à jour', 'Erreur');
        this.savingUser = false;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Create modal
  // ---------------------------------------------------------------------------

  get availableRoles(): string[] {
    if (this.currentUser?.role === UserRole.SUPERADMIN) {
      return Object.values(UserRole);
    }
    return [UserRole.PFS, UserRole.ACTOR_A, UserRole.ACTOR_B, UserRole.ACTOR_C];
  }

  openCreate(): void {
    this.newUser = { firstName: '', lastName: '', email: '', phone: '' };
    this.newUserRole = UserRole.ACTOR_A;
    this.showCreateModal = true;
  }

  closeCreate(): void {
    this.showCreateModal = false;
  }

  createUser(): void {
    if (!this.newUser.firstName || !this.newUser.lastName || !this.newUser.email) {
      this.toastr.warning('Veuillez remplir tous les champs obligatoires', 'Attention');
      return;
    }
    this.creatingUser = true;
    const payload = {
      ...this.newUser,
      role: this.newUserRole,
      ipccSectorId: this.newUserRole === UserRole.PFS ? this.newUser.ipccSectorId : undefined,
    };
    this.userService.create(payload).subscribe({
      next: () => {
        this.toastr.success('Utilisateur créé — en attente d\'activation', 'Succès');
        this.creatingUser = false;
        this.closeCreate();
        this.loadUsers();
      },
      error: (err) => {
        this.toastr.danger(err.error?.message || 'Erreur lors de la création', 'Erreur');
        this.creatingUser = false;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Toggle actif / inactif
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // Réinitialisation des identifiants
  // ---------------------------------------------------------------------------

  /** Un PFN ne peut pas réinitialiser un SUPERADMIN (anti-escalade, même règle que côté backend). */
  canResetCredentials(user: User): boolean {
    if (user.role === UserRole.SUPERADMIN && this.currentUser?.role !== UserRole.SUPERADMIN) {
      return false;
    }
    return true;
  }

  /** Mêmes règles que canResetCredentials, plus l'interdiction de se supprimer soi-même. */
  canDelete(user: User): boolean {
    if (user.id === this.currentUser?.id) {
      return false;
    }
    if (user.role === UserRole.SUPERADMIN && this.currentUser?.role !== UserRole.SUPERADMIN) {
      return false;
    }
    return true;
  }

  resetCredentials(user: User): void {
    const confirmed = confirm(
      `Réinitialiser les identifiants de ${user.firstName} ${user.lastName} ? ` +
      `Un nouveau mot de passe temporaire lui sera envoyé par e-mail.`
    );
    if (!confirmed) return;

    this.userService.resetCredentials(user.id).subscribe({
      next: (updated) => {
        const idx = this.users.findIndex(u => u.id === updated.id);
        if (idx !== -1) this.users[idx] = updated;
        this.toastr.success(`Nouveaux identifiants envoyés à ${updated.email}`, 'Succès');
      },
      error: (err) => this.toastr.danger(err.error?.message || 'Erreur lors de la réinitialisation', 'Erreur')
    });
  }

  // ---------------------------------------------------------------------------
  // Suppression logique
  // ---------------------------------------------------------------------------

  deleteUser(user: User): void {
    this.dialogService.open(ConfirmDialogComponent, {
      context: {
        title: "Supprimer l'utilisateur",
        message: `Supprimer définitivement ${user.firstName} ${user.lastName} ? Cette action est irréversible.`,
        confirmLabel: 'Supprimer',
        confirmStatus: 'danger',
      }
    }).onClose.subscribe((confirmed: boolean) => {
      if (!confirmed) return;

      this.userService.deleteUser(user.id).subscribe({
        next: () => {
          this.users = this.users.filter(u => u.id !== user.id);
          this.totalElements--;
          this.toastr.success(`${user.firstName} ${user.lastName} a été supprimé`, 'Succès');
        },
        error: (err) => this.toastr.danger(err.error?.message || 'Erreur lors de la suppression', 'Erreur')
      });
    });
  }

  getRoleBadgeClass(role: string): string {
    const map: Record<string, string> = {
      SUPERADMIN: 'badge-superadmin',
      PFN:        'badge-pfn',
      PFS:        'badge-pfs',
      ACTOR_A:    'badge-actor-a',
      ACTOR_B:    'badge-actor-b',
      ACTOR_C:    'badge-actor-c',
    };
    return map[role] || 'badge-default';
  }
}
