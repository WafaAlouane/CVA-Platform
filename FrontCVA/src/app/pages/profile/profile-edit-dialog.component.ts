import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NbButtonModule, NbCardModule, NbDialogRef, NbIconModule, NbInputModule } from '@nebular/theme';
import { UserService } from '../../@core/services/domain/user.service';
import { User } from '../../@core/models/user.model';

@Component({
  selector: 'app-profile-edit-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NbCardModule, NbButtonModule, NbIconModule, NbInputModule],
  template: `
    <nb-card class="edit-dialog-card">
      <nb-card-header class="edit-dialog-header">
        <span>Modifier mes informations</span>
        <button nbButton ghost size="small" class="close-icon-btn" (click)="close()" aria-label="Fermer">
          <nb-icon icon="close-outline"></nb-icon>
        </button>
      </nb-card-header>
      <nb-card-body class="edit-dialog-body">
        <form [formGroup]="form">
          <div class="form-field">
            <label for="firstName">Prénom</label>
            <input nbInput fullWidth id="firstName" formControlName="firstName" />
          </div>
          <div class="form-field">
            <label for="lastName">Nom</label>
            <input nbInput fullWidth id="lastName" formControlName="lastName" />
          </div>
          <div class="form-field">
            <label for="email">Email</label>
            <input nbInput fullWidth id="email" type="email" formControlName="email" />
          </div>
        </form>
        <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>
      </nb-card-body>
      <nb-card-footer class="edit-dialog-footer">
        <button nbButton size="small" status="basic" (click)="close()" [disabled]="saving">Annuler</button>
        <button nbButton size="small" status="primary" (click)="save()"
                [disabled]="form.invalid || form.pristine || saving">
          {{ saving ? 'Enregistrement...' : 'Enregistrer' }}
        </button>
      </nb-card-footer>
    </nb-card>
  `,
  styles: [`
    .edit-dialog-card {
      max-width: 26rem;
      margin: 0;
    }
    .edit-dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .close-icon-btn {
      padding: 0;
      min-width: 1.5rem;
    }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      margin-bottom: 1rem;

      label {
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #8f9bb3;
      }
    }
    .error-message {
      color: #e53935;
      font-size: 0.85rem;
      margin: 0.5rem 0 0;
    }
    .edit-dialog-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
    }
  `]
})
export class ProfileEditDialogComponent implements OnInit {
  @Input() user!: User;

  form!: FormGroup;
  saving = false;
  errorMessage: string | null = null;

  constructor(
    private dialogRef: NbDialogRef<ProfileEditDialogComponent>,
    private fb: FormBuilder,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      firstName: [this.user.firstName, Validators.required],
      lastName: [this.user.lastName, Validators.required],
      email: [this.user.email, [Validators.required, Validators.email]]
    });
  }

  save(): void {
    if (this.form.invalid || this.form.pristine || this.saving) return;

    this.saving = true;
    this.errorMessage = null;

    this.userService.updateMe(this.form.value).subscribe({
      next: (updated) => {
        this.saving = false;
        this.dialogRef.close(updated);
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error.message || 'Erreur lors de la mise à jour du profil';
      }
    });
  }

  close(): void {
    this.dialogRef.close();
  }
}
