package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.Territory;
import tn.cva.platform.domain.enums.TerritoryType;
import tn.cva.platform.repository.TerritoryRepository;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * CommandLineRunner that seeds territories from official CSV data.
 * 
 * This is the ONLY way territories are created in the system.
 * Manual creation by users is NOT allowed.
 * 
 * The seeder is IDEMPOTENT - it can be run multiple times without duplicating data.
 * Territories are identified by their unique code.
 * 
 * Data sources:
 * - regions.csv: id, nb_communes, nom, population, superficie
 * - communes.csv: id, commune, population, superficie, unite_superficie, region_id
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class TerritorySeeder implements CommandLineRunner {

    private final TerritoryRepository territoryRepository;

    // Map from CSV id to official region code (from V5 migration)
    private static final Map<String, String> CSV_TO_OFFICIAL_REGION_CODE = new HashMap<>();
    static {
        CSV_TO_OFFICIAL_REGION_CODE.put("1", "TN-12"); // ARIANA
        CSV_TO_OFFICIAL_REGION_CODE.put("2", "TN-31"); // BEJA
        CSV_TO_OFFICIAL_REGION_CODE.put("3", "TN-13"); // BEN AROUS
        CSV_TO_OFFICIAL_REGION_CODE.put("4", "TN-23"); // BIZERTE
        CSV_TO_OFFICIAL_REGION_CODE.put("5", "TN-81"); // GABES
        CSV_TO_OFFICIAL_REGION_CODE.put("6", "TN-71"); // GAFSA
        CSV_TO_OFFICIAL_REGION_CODE.put("7", "TN-32"); // JENDOUBA
        CSV_TO_OFFICIAL_REGION_CODE.put("8", "TN-41"); // KAIROUAN
        CSV_TO_OFFICIAL_REGION_CODE.put("9", "TN-42"); // KASSERINE
        CSV_TO_OFFICIAL_REGION_CODE.put("10", "TN-73"); // KEBILI
        CSV_TO_OFFICIAL_REGION_CODE.put("11", "TN-33"); // KEF
        CSV_TO_OFFICIAL_REGION_CODE.put("12", "TN-53"); // MAHDIA
        CSV_TO_OFFICIAL_REGION_CODE.put("13", "TN-14"); // MANOUBA
        CSV_TO_OFFICIAL_REGION_CODE.put("14", "TN-82"); // MEDENINE
        CSV_TO_OFFICIAL_REGION_CODE.put("15", "TN-52"); // MONASTIR
        CSV_TO_OFFICIAL_REGION_CODE.put("16", "TN-21"); // NABEUL
        CSV_TO_OFFICIAL_REGION_CODE.put("17", "TN-61"); // SFAX
        CSV_TO_OFFICIAL_REGION_CODE.put("18", "TN-43"); // SIDI BOUZID
        CSV_TO_OFFICIAL_REGION_CODE.put("19", "TN-34"); // SILIANA
        CSV_TO_OFFICIAL_REGION_CODE.put("20", "TN-51"); // SOUSSE
        CSV_TO_OFFICIAL_REGION_CODE.put("21", "TN-83"); // TATAOUINE
        CSV_TO_OFFICIAL_REGION_CODE.put("22", "TN-72"); // TOZEUR
        CSV_TO_OFFICIAL_REGION_CODE.put("23", "TN-11"); // TUNIS
        CSV_TO_OFFICIAL_REGION_CODE.put("24", "TN-22"); // ZAGHOUAN
    }

    // Cache for quick lookup during seeding
    private final Map<String, Territory> regionCache = new HashMap<>();

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        log.info("=== Starting Territory Seeder ===");
        
        // Step 1: Create Tunisia country if not exists
        Territory tunisia = seedCountry("TN", "Tunisie");
        
        // Regions are already seeded perfectly via Flyway (TN-11 to TN-83).
        // Therefore, we do NOT call seedRegions() from the UI duplicate mechanism anymore.
        // The UI will display exactly 24 regions now.
        
        // Step 3: Load communes from CSV
        seedCommunes();
        
        log.info("=== Territory Seeding Complete ===");
        log.info("Total territories in database: {}", territoryRepository.count());
    }

    /**
     * Create or get the country territory
     */
    private Territory seedCountry(String code, String name) {
        return territoryRepository.findByCode(code)
                .orElseGet(() -> {
                    log.info("Creating country: {} ({})", name, code);
                    Territory country = new Territory();
                    country.setCode(code);
                    country.setName(name);
                    country.setType(TerritoryType.COUNTRY);
                    country.setDescription("Republic of Tunisia");
                    return territoryRepository.save(country);
                });
    }

    /**
     * Seed regions from regions.csv
     * CSV format: id,nb_communes,nom,population,superficie
     */
    private void seedRegions(Territory country) throws Exception {
        log.info("Loading regions from regions.csv...");
        
        ClassPathResource resource = new ClassPathResource("data/regions.csv");
        if (!resource.exists()) {
            log.warn("regions.csv not found in classpath. Skipping region seeding.");
            return;
        }
        
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            
            // Skip header
            String header = reader.readLine();
            if (header == null) {
                log.warn("regions.csv is empty");
                return;
            }
            
            String line;
            int count = 0;
            while ((line = reader.readLine()) != null) {
                String[] parts = parseCsvLine(line);
                if (parts.length >= 5) {
                    String regionId = parts[0].trim();
                    String nbCommunesStr = parts[1].trim();
                    String name = parts[2].trim();
                    String populationStr = parts[3].trim();
                    String superficieStr = parts[4].trim();
                    
                    // Create unique code for region (e.g., TN-1, TN-2)
                    String code = "TN-REG-" + regionId;
                    
                    Territory region = territoryRepository.findByCode(code)
                            .orElseGet(() -> {
                                Territory r = new Territory();
                                r.setCode(code);
                                r.setType(TerritoryType.REGION);
                                r.setParent(country);
                                return r;
                            });
                    
                    region.setName(name);
                    region.setPopulation(parseInteger(populationStr));
                    region.setSuperficie(parseDouble(superficieStr));
                    region.setNbCommunes(parseInteger(nbCommunesStr));
                    
                    territoryRepository.save(region);
                    regionCache.put(regionId, region);
                    count++;
                }
            }
            log.info("Loaded {} regions", count);
        }
    }

    /**
     * Seed communes from communes.csv
     * CSV format: id,commune,population,superficie,unite_superficie,region_id
     */
    private void seedCommunes() throws Exception {
        log.info("Loading communes from communes.csv...");
        
        ClassPathResource resource = new ClassPathResource("data/communes.csv");
        if (!resource.exists()) {
            log.warn("communes.csv not found in classpath. Skipping commune seeding.");
            return;
        }
        
        if (regionCache.isEmpty()) {
            log.info("Building region cache from database...");
            territoryRepository.findByType(TerritoryType.REGION).forEach(r -> {
                regionCache.put(r.getCode(), r);
            });
        }
        
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            
            // Skip header
            String header = reader.readLine();
            if (header == null) {
                log.warn("communes.csv is empty");
                return;
            }
            
            String line;
            int count = 0;
            int skipped = 0;
            while ((line = reader.readLine()) != null) {
                String[] parts = parseCsvLine(line);
                if (parts.length >= 6) {
                    String communeId = parts[0].trim();
                    String name = parts[1].trim();
                    String populationStr = parts[2].trim();
                    String superficieStr = parts[3].trim();
                    // parts[4] is unite_superficie (km2)
                    String regionId = parts[5].trim();
                    
                    // Find parent region using the static map
                    String officialCode = CSV_TO_OFFICIAL_REGION_CODE.get(regionId);
                    if (officialCode == null) {
                        log.warn("Skipping commune {} - official code not mapped for region csv id {}", name, regionId);
                        skipped++;
                        continue;
                    }
                    
                    Territory parentRegion = regionCache.get(officialCode);
                    if (parentRegion == null) {
                        log.debug("Region {} not found in cache for commune {}. Looking up in database...", officialCode, name);
                        parentRegion = territoryRepository.findByCode(officialCode).orElse(null);
                        if (parentRegion != null) {
                            regionCache.put(officialCode, parentRegion);
                        }
                    }
                    
                    if (parentRegion == null) {
                        log.warn("Skipping commune {} - region {} not found", name, regionId);
                        skipped++;
                        continue;
                    }
                    
                    // Create unique code for commune (e.g., TN-COM-89)
                    String code = "TN-COM-" + communeId;
                    
                    Territory commune = territoryRepository.findByCode(code)
                            .orElseGet(() -> {
                                Territory c = new Territory();
                                c.setCode(code);
                                c.setType(TerritoryType.COMMUNE);
                                return c;
                            });
                    
                    commune.setName(name);
                    commune.setParent(parentRegion);
                    commune.setPopulation(parseInteger(populationStr));
                    commune.setSuperficie(parseDouble(superficieStr));
                    
                    territoryRepository.save(commune);
                    count++;
                }
            }
            log.info("Loaded {} communes ({} skipped)", count, skipped);
        }
    }

    /**
     * Parse a CSV line handling quoted values
     */
    private String[] parseCsvLine(String line) {
        // Simple CSV parsing - handles basic cases
        return line.split(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)", -1);
    }

    /**
     * Parse integer safely
     */
    private Integer parseInteger(String value) {
        if (value == null || value.isEmpty()) {
            return null;
        }
        try {
            return Integer.parseInt(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /**
     * Parse double safely, handling scientific notation
     */
    private Double parseDouble(String value) {
        if (value == null || value.isEmpty()) {
            return null;
        }
        try {
            return Double.parseDouble(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
