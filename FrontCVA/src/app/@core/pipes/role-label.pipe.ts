import { Pipe, PipeTransform } from '@angular/core';

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'Super Administrateur',
  PFN: 'Point Focal National',
  PFS: 'Point Focal Sectoriel',
  ACTOR_A: 'Fournisseurs de données',
  ACTOR_B: 'Répartiteurs',
  ACTOR_C: 'Contrôleurs qualité',
};

@Pipe({ name: 'roleLabel' })
export class RoleLabelPipe implements PipeTransform {
  transform(role: string | null | undefined): string {
    if (!role) {
      return '';
    }
    return ROLE_LABELS[role] ?? role;
  }
}
