package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ActivitySector;
import tn.cva.platform.domain.IpccSector;
import tn.cva.platform.repository.ActivitySectorRepository;
import tn.cva.platform.repository.IpccSectorRepository;

/**
 * CommandLineRunner that seeds both IPCC and Activity sectors.
 * 
 * This seeder is IDEMPOTENT - it can be run multiple times without duplicating data.
 * Sectors are identified by their unique code.
 * 
 * <h2>Why Two Sector Types?</h2>
 * <p>
 * The CVA Platform distinguishes between two types of sectors for IGES (Inventaire des Gaz à Effet de Serre) compliance:
 * </p>
 * 
 * <h3>1. IPCC Sectors (Secteurs GIEC)</h3>
 * <p>
 * Regulatory inventory structure defined by UNFCCC for Biennial Transparency Reports (BTR).
 * These 5 sectors are mandatory for international reporting:
 * </p>
 * <ul>
 *   <li>1 - Energy: Fuel combustion and fugitive emissions</li>
 *   <li>2 - IPPU: Industrial processes and product use (non-energy emissions)</li>
 *   <li>3 - Agriculture: Agricultural emissions (livestock, soils)</li>
 *   <li>4 - LULUCF: Land use and forestry carbon changes</li>
 *   <li>5 - Waste: Solid waste and wastewater emissions</li>
 * </ul>
 * <p>Used to classify: Flux entities (energy/emission flows)</p>
 * 
 * <h3>2. Activity Sectors (Secteurs d'Activité)</h3>
 * <p>
 * Economic/usage categories for domestic analysis and L2 ventilation.
 * These represent how energy is consumed by different economic sectors:
 * </p>
 * <ul>
 *   <li>INDUSTRY - Industrie: Manufacturing, mining, construction</li>
 *   <li>TRANSPORT - Transport: Road, rail, air, maritime</li>
 *   <li>BUILDINGS - Bâtiment: Residential and commercial buildings</li>
 *   <li>AGRICULTURE - Agriculture: Agricultural operations</li>
 *   <li>WASTE - Déchets: Waste management facilities</li>
 * </ul>
 * <p>Used for: L2 ventilation (VentilationLine with dimension=SECTOR)</p>
 */
@Component
@Order(1) // Run early in the startup sequence
@RequiredArgsConstructor
@Slf4j
public class SectorSeeder implements CommandLineRunner {

    private final IpccSectorRepository ipccSectorRepository;
    private final ActivitySectorRepository activitySectorRepository;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        log.info("=== Starting Sector Seeder ===");
        
        seedIpccSectors();
        seedActivitySectors();
        
        log.info("=== Sector Seeding Complete ===");
        log.info("IPCC sectors in database: {}", ipccSectorRepository.count());
        log.info("Activity sectors in database: {}", activitySectorRepository.count());
    }

    /**
     * Seed the 5 official IPCC sectors.
     */
    private void seedIpccSectors() {
        log.info("Seeding IPCC sectors...");

        seedIpccSector("1", "Energy", "Énergie",
            "Emissions from fuel combustion in energy industries, manufacturing, transport, and other sectors. " +
            "Also includes fugitive emissions from solid fuels, oil, and natural gas.");

        seedIpccSector("2", "Industrial Processes and Product Use", "PIUP (Procédés Industriels et Utilisation des Produits)",
            "Non-energy emissions from industrial processes: mineral industry, chemical industry, metal industry, " +
            "electronics, product uses as substitutes for ODS, and other product manufacture and use.");

        seedIpccSector("3", "Agriculture", "Agriculture",
            "Emissions from enteric fermentation, manure management, rice cultivation, agricultural soils, " +
            "field burning of agricultural residues, and liming/urea application.");

        seedIpccSector("4", "LULUCF", "UTCATF (Utilisation des Terres, Changement d'Affectation des Terres et Foresterie)",
            "Carbon stock changes and emissions from forest land, cropland, grassland, wetlands, settlements, " +
            "and other land. Includes harvested wood products.");

        seedIpccSector("5", "Waste", "Déchets",
            "Emissions from solid waste disposal, biological treatment of solid waste, incineration and " +
            "open burning of waste, and wastewater treatment and discharge.");
    }

    /**
     * Seed an IPCC sector if it doesn't exist.
     */
    private void seedIpccSector(String code, String name, String nameFr, String description) {
        if (ipccSectorRepository.existsByCode(code)) {
            log.debug("IPCC sector {} already exists, skipping", code);
            return;
        }

        log.info("Creating IPCC sector: {} - {}", code, name);
        IpccSector sector = new IpccSector();
        sector.setCode(code);
        sector.setName(name);
        sector.setNameFr(nameFr);
        sector.setDescription(description);
        sector.setActive(true);
        ipccSectorRepository.save(sector);
    }

    /**
     * Seed default Activity sectors for L2 ventilation.
     */
    private void seedActivitySectors() {
        log.info("Seeding Activity sectors...");

        seedActivitySector("INDUSTRY", "Industrie",
            "Consommation énergétique du secteur industriel: manufactures, extraction minière, construction.");

        seedActivitySector("TRANSPORT", "Transport",
            "Consommation énergétique du secteur transport: routier, ferroviaire, aérien, maritime.");

        seedActivitySector("BUILDINGS", "Bâtiment",
            "Consommation énergétique des bâtiments: résidentiel et tertiaire (bureaux, commerces, services).");

        seedActivitySector("AGRICULTURE", "Agriculture",
            "Consommation énergétique du secteur agricole: exploitations agricoles, irrigation, serres.");

        seedActivitySector("WASTE", "Déchets",
            "Consommation énergétique liée à la gestion des déchets: centres de traitement, incinérateurs.");
    }

    /**
     * Seed an Activity sector if it doesn't exist.
     */
    private void seedActivitySector(String code, String name, String description) {
        if (activitySectorRepository.existsByCode(code)) {
            log.debug("Activity sector {} already exists, skipping", code);
            return;
        }

        log.info("Creating Activity sector: {} - {}", code, name);
        ActivitySector sector = new ActivitySector();
        sector.setCode(code);
        sector.setName(name);
        sector.setDescription(description);
        sector.setActive(true);
        activitySectorRepository.save(sector);
    }
}
