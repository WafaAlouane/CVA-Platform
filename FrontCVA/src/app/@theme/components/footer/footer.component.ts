import { Component } from '@angular/core';

@Component({
  selector: 'ngx-footer',
  styleUrls: ['./footer.component.scss'],
  template: `
    <span class="created-by">
      <b>CVA Platform</b> - Plateforme Nationale de Gouvernance IGES Tunisie © 2024
    </span>
  `,
})
export class FooterComponent {
}
