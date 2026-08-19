package tn.cva.platform.domain.enums;

public enum UserRole {
    SUPERADMIN,   // Administrateur global plateforme
    PFN,          // Point Focal National (1 par pays)
    PFS,          // Point Focal Sectoriel (par secteur IGES)
    ACTOR_A,      // Fournisseur de données (soumet les données)
    ACTOR_B,      // Répartiteur (ventile les données)
    ACTOR_C       // Contrôleur qualité (vérifie la cohérence)
    ;

    public String getLabel() {
        switch (this) {
            case SUPERADMIN:
                return "Super Administrateur";
            case PFN:
                return "Point Focal National";
            case PFS:
                return "Point Focal Sectoriel";
            case ACTOR_A:
                return "Fournisseurs de données";
            case ACTOR_B:
                return "Répartiteurs";
            case ACTOR_C:
                return "Contrôleurs qualité";
            default:
                return name();
        }
    }
}
