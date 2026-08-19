import { ResilienceSector } from '../../@core/models/resilience.model';

/**
 * Static, non-generated pedagogical content for the 6 ND-GAIN vulnerability
 * sectors, plus generic adaptation pathways per sector. Descriptions and
 * underlying indicator examples reflect the public ND-GAIN methodology
 * (https://gain.nd.edu/our-work/country-index/methodology/) - not invented.
 *
 * The `recommendations` are well-known, general climate adaptation practices
 * (IPCC AR6 WG2 / UNFCCC National Adaptation Plan guidance) - generic good
 * practice, not a model output and not claimed to be Tunisia-specific. The
 * UI must label them "Pistes d'action générales", never "recommandation
 * personnalisée".
 */
export interface ResilienceSectorContent {
  key: ResilienceSector;
  description: string;
  indicatorExamples: string[];
  recommendations: string[];
  /**
   * General explanation of the physical/social risk if this sector is left
   * unaddressed - generic, not a model output, must be shown as general
   * context rather than a country-specific prediction.
   */
  riskImplication: string;
}

export const RESILIENCE_SECTOR_CONTENT: Record<Exclude<ResilienceSector, 'global'>, ResilienceSectorContent> = {
  water: {
    key: 'water',
    description: "Mesure l'exposition et la capacité d'adaptation liées aux ressources en eau.",
    indicatorExamples: [
      'Évolution prévue du ruissellement annuel',
      "Dépendance à l'eau importée",
      "Accès à l'eau potable",
    ],
    recommendations: [
      'Renforcer la gestion de la demande en eau (réduction des pertes, tarification incitative).',
      "Diversifier les sources d'approvisionnement (réutilisation des eaux usées traitées, dessalement raisonné).",
    ],
    riskImplication: "Risque de stress hydrique accru, tensions sur l'approvisionnement en période de sécheresse.",
  },
  food: {
    key: 'food',
    description: "Mesure la sensibilité du système alimentaire au changement climatique.",
    indicatorExamples: [
      'Évolution prévue du rendement des céréales',
      'Dépendance aux importations alimentaires',
      'Malnutrition infantile',
    ],
    recommendations: [
      'Diversifier les cultures vers des variétés résistantes à la sécheresse.',
      "Renforcer les systèmes d'alerte précoce et les stocks de sécurité alimentaire.",
    ],
    riskImplication: "Risque d'insécurité alimentaire si les rendements agricoles se dégradent sans adaptation.",
  },
  health: {
    key: 'health',
    description: 'Mesure la vulnérabilité du système de santé face aux risques climatiques.',
    indicatorExamples: [
      'Capacité du système de santé',
      'Exposition aux maladies liées au climat',
    ],
    recommendations: [
      'Renforcer les systèmes de surveillance des maladies sensibles au climat.',
      'Améliorer l\'accès aux soins de santé primaires dans les zones vulnérables.',
    ],
    riskImplication: 'Risque de saturation du système de santé lors d\'événements climatiques extrêmes (canicules, maladies vectorielles).',
  },
  ecosystems: {
    key: 'ecosystems',
    description: 'Mesure la dépendance et la fragilité du capital naturel du pays.',
    indicatorExamples: [
      'Biomes menacés',
      'Aires protégées',
      'Dépendance aux ressources naturelles',
    ],
    recommendations: [
      'Étendre et mieux gérer les aires protégées.',
      'Restaurer les écosystèmes dégradés (reboisement, protection des zones humides).',
    ],
    riskImplication: "Risque de dégradation des écosystèmes qui soutiennent l'agriculture et les ressources naturelles.",
  },
  habitat: {
    key: 'habitat',
    description: 'Mesure l\'exposition des zones habitées aux risques climatiques.',
    indicatorExamples: [
      'Population en zones côtières/urbaines à risque',
      'Qualité du logement',
    ],
    recommendations: [
      'Intégrer les risques climatiques dans la planification urbaine.',
      'Améliorer la qualité et la résilience du logement dans les zones à risque.',
    ],
    riskImplication: "Risque d'exposition accrue des zones habitées aux inondations ou à l'érosion côtière.",
  },
  infrastructure: {
    key: 'infrastructure',
    description: 'Mesure la résilience des infrastructures essentielles.',
    indicatorExamples: [
      'Accès à une électricité fiable',
      'Qualité des routes et des ports',
      "Dépendance à l'agriculture pluviale",
    ],
    recommendations: [
      'Diversifier le mix énergétique et renforcer la fiabilité du réseau électrique.',
      'Adapter les infrastructures de transport aux événements climatiques extrêmes.',
    ],
    riskImplication: 'Risque de défaillance des réseaux essentiels (eau, électricité, transport) lors de chocs climatiques.',
  },
};
