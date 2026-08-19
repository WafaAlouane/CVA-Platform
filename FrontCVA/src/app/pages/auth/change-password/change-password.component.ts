import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../@core/services/technical/auth.service';

@Component({
  selector: 'ngx-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss']
})
export class ChangePasswordComponent {
  form: FormGroup;
  isLoading = false;
  errorMessage = '';

  showOldPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  /** Vrai si l'utilisateur arrive ici obligé (mot de passe temporaire), pas par choix depuis son profil. */
  get isForced(): boolean {
    return !!this.authService.currentUserValue?.mustChangePassword;
  }

  /** 0 = vide, 1 = faible, 2 = moyen, 3 = fort. */
  get passwordStrength(): number {
    const value: string = this.newPasswordControl?.value || '';
    if (!value) return 0;

    const typesCount = [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/]
      .filter(pattern => pattern.test(value)).length;

    if (value.length < 8 || typesCount <= 1) return 1;
    if (typesCount >= 3) return 3;
    return 2;
  }

  get passwordStrengthLabel(): string {
    switch (this.passwordStrength) {
      case 1: return 'Faible';
      case 2: return 'Moyen';
      case 3: return 'Fort';
      default: return '';
    }
  }

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.form = this.formBuilder.group({
      oldPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    }, { validators: this.passwordsMatch });
  }

  private passwordsMatch(group: FormGroup) {
    const newPassword = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { passwordsMismatch: true };
  }

  get oldPasswordControl() { return this.form.get('oldPassword'); }
  get newPasswordControl() { return this.form.get('newPassword'); }
  get confirmPasswordControl() { return this.form.get('confirmPassword'); }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.changePassword(
      this.form.value.oldPassword,
      this.form.value.newPassword
    ).subscribe({
      next: () => {
        this.router.navigate(['/pages/dashboard']);
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Erreur lors du changement de mot de passe';
        this.isLoading = false;
      }
    });
  }
}
