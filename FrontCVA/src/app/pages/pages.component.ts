import { Component, OnInit } from '@angular/core';
import { NbMenuItem } from '@nebular/theme';
import { MENU_ITEMS } from './pages-menu';
import { AuthService } from '../@core/services/technical/auth.service';
import { UserRole } from '../@core/models/user.model';

@Component({
  selector: 'ngx-pages',
  styleUrls: ['pages.component.scss'],
  template: `
    <ngx-one-column-layout>
      <nb-menu [items]="menu"></nb-menu>
      <router-outlet></router-outlet>
    </ngx-one-column-layout>
  `,
})
export class PagesComponent implements OnInit {
  menu: NbMenuItem[] = [];

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    const role = this.authService.currentUserValue?.role as UserRole;
    const isAdmin = [UserRole.SUPERADMIN, UserRole.PFN].includes(role);
    this.menu = isAdmin ? MENU_ITEMS : MENU_ITEMS.filter(
      item => item.title !== 'Administration'
    );
  }
}
