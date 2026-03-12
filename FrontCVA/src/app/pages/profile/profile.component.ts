import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../@core/services/technical/auth.service';
import { LoginResponse } from '../../@core/models/user.model';
import { NbToastrService } from '@nebular/theme';

@Component({
  selector: 'ngx-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  user: LoginResponse | null = null;
  editMode = false;
  avatarUrl = 'assets/images/nick.png';
  private newAvatarUrl: string | null = null;
  
  editUser: { firstName: string; lastName: string; email: string } = {
    firstName: '',
    lastName: '',
    email: ''
  };

  constructor(
    private authService: AuthService,
    private toastrService: NbToastrService
  ) {}

  ngOnInit(): void {
    this.user = this.authService.currentUserValue;
    
    // Charger l'avatar sauvegardé
    const savedAvatar = localStorage.getItem('userAvatar');
    if (savedAvatar) {
      this.avatarUrl = savedAvatar;
    }
    
    if (this.user) {
      this.editUser = {
        firstName: this.user.firstName,
        lastName: this.user.lastName,
        email: this.user.email
      };
    }
  }

  toggleEditMode(): void {
    this.editMode = true;
    this.newAvatarUrl = null;
    if (this.user) {
      this.editUser = {
        firstName: this.user.firstName,
        lastName: this.user.lastName,
        email: this.user.email
      };
    }
  }

  cancelEdit(): void {
    this.editMode = false;
    // Restaurer l'avatar précédent si modifié
    const savedAvatar = localStorage.getItem('userAvatar');
    this.avatarUrl = savedAvatar || 'assets/images/nick.png';
    this.newAvatarUrl = null;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Vérifier la taille (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        this.toastrService.warning('L\'image ne doit pas dépasser 2MB', 'Attention');
        return;
      }
      
      // Vérifier le type
      if (!file.type.startsWith('image/')) {
        this.toastrService.warning('Veuillez sélectionner une image', 'Attention');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        this.newAvatarUrl = e.target?.result as string;
        this.avatarUrl = this.newAvatarUrl;
      };
      reader.readAsDataURL(file);
    }
  }

  saveProfile(): void {
    if (this.user) {
      this.user.firstName = this.editUser.firstName;
      this.user.lastName = this.editUser.lastName;
      
      // Mettre à jour le localStorage
      const storedUser = localStorage.getItem('currentUser');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        userData.firstName = this.editUser.firstName;
        userData.lastName = this.editUser.lastName;
        localStorage.setItem('currentUser', JSON.stringify(userData));
      }
      
      // Sauvegarder l'avatar
      if (this.newAvatarUrl) {
        localStorage.setItem('userAvatar', this.newAvatarUrl);
      }
      
      this.toastrService.success('Profil mis à jour avec succès', 'Succès');
      this.editMode = false;
      this.newAvatarUrl = null;
    }
  }
}
