import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NbDialogService } from '@nebular/theme';
import { AuthService } from '../../@core/services/technical/auth.service';
import { UserService } from '../../@core/services/domain/user.service';
import { User } from '../../@core/models/user.model';
import { ProfileEditDialogComponent } from './profile-edit-dialog.component';

@Component({
  selector: 'ngx-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  user: User | null = null;

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private router: Router,
    private dialogService: NbDialogService
  ) {}

  ngOnInit(): void {
    this.userService.getMe().subscribe({
      next: (u) => (this.user = u),
      error: () => {
        // Fallback to cached token data if /me is unavailable
        const cached = this.authService.currentUserValue;
        if (cached) {
          this.user = {
            id: cached.id,
            email: cached.email,
            firstName: cached.firstName,
            lastName: cached.lastName,
            role: cached.role,
            active: true
          };
        }
      }
    });
  }

  goToChangePassword(): void {
    this.router.navigate(['/auth/change-password']);
  }

  openEditDialog(): void {
    if (!this.user) return;

    this.dialogService.open(ProfileEditDialogComponent, {
      closeOnEsc: true,
      closeOnBackdropClick: true,
      context: { user: this.user }
    }).onClose.subscribe((updated: User | undefined) => {
      if (!updated) return;

      this.user = updated;

      const current = this.authService.currentUserValue;
      if (current) {
        this.authService.refreshUser({
          ...current,
          firstName: updated.firstName,
          lastName: updated.lastName,
          email: updated.email
        });
      }
    });
  }

  getInitials(): string {
    if (!this.user) return '';
    const first = this.user.firstName?.[0] ?? '';
    const last = this.user.lastName?.[0] ?? '';
    return (first + last).toUpperCase();
  }
}
