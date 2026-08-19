package tn.cva.platform.dto.sig;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Territoire (region) avec les donnees d'activite agregees visibles pour
 * l'utilisateur courant (RBAC applique en amont dans SigService).
 *
 * Pas de geometrie ici : les contours SIG viennent d'un GeoJSON statique servi
 * par le frontend (assets/geo/tunisia-regions.geojson), fusionne cote client
 * avec ces valeurs par nom de territoire.
 *
 * Si aggregates est vide, le territoire n'a aucune declaration visible pour cet
 * utilisateur : le frontend doit l'afficher en gris neutre, jamais comme "valeur 0".
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SigTerritoryDto {
    private Long territoryId;
    private String code;
    private String name;
    private List<SigFluxAggregateDto> aggregates;
    private int declarationCount;
}
