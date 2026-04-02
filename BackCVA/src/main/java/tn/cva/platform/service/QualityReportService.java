package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ActivityData;
import tn.cva.platform.domain.Flux;
import tn.cva.platform.domain.VentilationLine;
import tn.cva.platform.domain.enums.VentilationDimension;
import tn.cva.platform.dto.QualityReportDto;
import tn.cva.platform.dto.QualityReportDto.DimensionValidation;
import tn.cva.platform.dto.QualityReportDto.QualityStatus;
import tn.cva.platform.dto.QualityReportDto.ValidationIssue;
import tn.cva.platform.repository.ActivityDataRepository;
import tn.cva.platform.repository.VentilationLineRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Service for generating quality reports on ActivityData.
 * Validates ventilation requirements and data consistency.
 */
@Service
@RequiredArgsConstructor
public class QualityReportService {

    private final ActivityDataRepository activityDataRepository;
    private final VentilationLineRepository ventilationLineRepository;

    // Default tolerance for sum validation (0.5%)
    private static final BigDecimal DEFAULT_TOLERANCE = new BigDecimal("0.5");

    @Transactional(readOnly = true)
    public QualityReportDto generateReport(Long activityDataId) {
        return generateReport(activityDataId, DEFAULT_TOLERANCE);
    }

    @Transactional(readOnly = true)
    public QualityReportDto generateReport(Long activityDataId, BigDecimal tolerance) {
        ActivityData activityData = activityDataRepository.findById(activityDataId)
                .orElseThrow(() -> new RuntimeException("ActivityData not found with id: " + activityDataId));

        Flux flux = activityData.getFlux();
        
        QualityReportDto report = new QualityReportDto();
        report.setActivityDataId(activityDataId);
        report.setFluxName(flux.getName());
        report.setStatus(activityData.getStatus().name());
        report.setTolerance(tolerance);
        report.setValueL0(activityData.getValueL0());
        report.setIssues(new ArrayList<>());

        // Validate each dimension
        report.setL1Validation(validateDimension(
                activityData, VentilationDimension.TERRITORY, "L1", 
                flux.isRequiresL1(), tolerance, report.getIssues()));
        
        report.setL2Validation(validateDimension(
                activityData, VentilationDimension.SECTOR, "L2", 
                flux.isRequiresL2(), tolerance, report.getIssues()));
        
        report.setL3Validation(validateDimension(
                activityData, VentilationDimension.TECHNOLOGY, "L3", 
                flux.isRequiresL3(), tolerance, report.getIssues()));
        
        // L4 - BILAN PAR INSTALLATION (INDÉPENDANT de L0 selon la spec)
        // L4 n'est PAS une ventilation de L0 — c'est un bilan comptable par poste.
        // Validation : juste vérifier la présence de lignes si requiresL4 = true.
        DimensionValidation l4 = new DimensionValidation();
        l4.setDimension("L4");
        l4.setRequired(flux.isRequiresL4());

        int l4LineCount = activityData.getInstallationBilan().size();
        l4.setLineCount(l4LineCount);
        l4.setHasData(l4LineCount > 0);

        // L4 est valide si : non requis OU (requis ET au moins 1 ligne présente)
        boolean l4Valid = !flux.isRequiresL4() || l4LineCount > 0;
        l4.setSumValid(l4Valid); // "sumValid" = "isPresent" pour L4
        l4.setSumValue(null);
        l4.setDifference(null);
        l4.setPercentageDiff(null);
        l4.setHasDuplicates(false);

        if (l4Valid) {
            l4.setStatus(QualityStatus.OK);
        } else {
            l4.setStatus(QualityStatus.ERROR);
            report.getIssues().add(new ValidationIssue(
                    "L4_MISSING", "ERROR", "L4",
                    "L4 (Installation bilan) is required but no lines found",
                    "Le bilan par installation (L4) est requis mais aucune ligne n'a été saisie"));
        }
        report.setL4Validation(l4);

        // Calculate overall status
        report.setOverallStatus(calculateOverallStatus(report));
        report.setSummary(generateSummary(report));

        return report;
    }

    private DimensionValidation validateDimension(
            ActivityData activityData,
            VentilationDimension dimension,
            String dimensionName,
            boolean required,
            BigDecimal tolerance,
            List<ValidationIssue> issues) {

        DimensionValidation validation = new DimensionValidation();
        validation.setDimension(dimensionName);
        validation.setRequired(required);

        List<VentilationLine> lines = ventilationLineRepository
                .findByActivityDataIdAndDimension(activityData.getId(), dimension);

        validation.setLineCount(lines.size());
        validation.setHasData(!lines.isEmpty());

        if (lines.isEmpty()) {
            validation.setSumValue(BigDecimal.ZERO);
            validation.setDifference(activityData.getValueL0());
            validation.setPercentageDiff(new BigDecimal("100"));
            validation.setSumValid(!required);
            validation.setHasDuplicates(false);
            
            if (required) {
                validation.setStatus(QualityStatus.ERROR);
                issues.add(new ValidationIssue(
                        dimensionName + "_MISSING", "ERROR", dimensionName,
                        "No " + dimensionName + " ventilation data found but it is required",
                        "Aucune donnée de ventilation " + dimensionName + " trouvée alors qu'elle est requise"));
            } else {
                validation.setStatus(QualityStatus.OK);
            }
            return validation;
        }

        // Calculate sum
        BigDecimal sum = lines.stream()
                .map(VentilationLine::getValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        validation.setSumValue(sum);

        // Calculate difference
        BigDecimal difference = activityData.getValueL0().subtract(sum).abs();
        validation.setDifference(difference);

        // Calculate percentage difference
        BigDecimal percentageDiff = BigDecimal.ZERO;
        if (activityData.getValueL0().compareTo(BigDecimal.ZERO) != 0) {
            percentageDiff = difference
                    .divide(activityData.getValueL0(), 6, RoundingMode.HALF_UP)
                    .multiply(new BigDecimal("100"));
        }
        validation.setPercentageDiff(percentageDiff);

        // Check if sum is within tolerance
        boolean sumValid = percentageDiff.compareTo(tolerance) <= 0;
        validation.setSumValid(sumValid);

        // Check for duplicates
        Set<String> referenceIds = new HashSet<>();
        boolean hasDuplicates = false;
        for (VentilationLine line : lines) {
            String refId = getReferenceId(line, dimension);
            if (refId != null && !referenceIds.add(refId)) {
                hasDuplicates = true;
                break;
            }
        }
        validation.setHasDuplicates(hasDuplicates);

        // Determine status
        if (!sumValid && required) {
            validation.setStatus(QualityStatus.ERROR);
            issues.add(new ValidationIssue(
                    dimensionName + "_SUM_MISMATCH", "ERROR", dimensionName,
                    String.format("Sum of %s ventilations (%.2f) differs from L0 (%.2f) by %.2f%% (tolerance: %.2f%%)",
                            dimensionName, sum, activityData.getValueL0(), percentageDiff, tolerance),
                    String.format("La somme des ventilations %s (%.2f) diffère de L0 (%.2f) de %.2f%% (tolérance: %.2f%%)",
                            dimensionName, sum, activityData.getValueL0(), percentageDiff, tolerance)));
        } else if (!sumValid) {
            validation.setStatus(QualityStatus.WARNING);
            issues.add(new ValidationIssue(
                    dimensionName + "_SUM_WARNING", "WARNING", dimensionName,
                    String.format("Sum of %s ventilations differs from L0 by %.2f%% (tolerance: %.2f%%)",
                            dimensionName, percentageDiff, tolerance),
                    String.format("La somme des ventilations %s diffère de L0 de %.2f%% (tolérance: %.2f%%)",
                            dimensionName, percentageDiff, tolerance)));
        } else {
            validation.setStatus(QualityStatus.OK);
        }

        if (hasDuplicates) {
            issues.add(new ValidationIssue(
                    dimensionName + "_DUPLICATES", "ERROR", dimensionName,
                    "Duplicate references found in " + dimensionName + " ventilation",
                    "Des références en double ont été trouvées dans la ventilation " + dimensionName));
            validation.setStatus(QualityStatus.ERROR);
        }

        return validation;
    }

    private String getReferenceId(VentilationLine line, VentilationDimension dimension) {
        return switch (dimension) {
            case TERRITORY -> line.getTerritory() != null ? 
                    line.getTerritory().getId().toString() : null;
            case SECTOR -> line.getActivitySector() != null ? 
                    line.getActivitySector().getId().toString() : null;
            case TECHNOLOGY -> line.getTechnology() != null ? 
                    line.getTechnology().getId().toString() : null;
        };
    }

    private QualityStatus calculateOverallStatus(QualityReportDto report) {
        List<QualityStatus> statuses = new ArrayList<>();
        statuses.add(report.getL1Validation().getStatus());
        statuses.add(report.getL2Validation().getStatus());
        statuses.add(report.getL3Validation().getStatus());
        statuses.add(report.getL4Validation().getStatus());

        if (statuses.contains(QualityStatus.ERROR)) {
            return QualityStatus.ERROR;
        }
        if (statuses.contains(QualityStatus.WARNING)) {
            return QualityStatus.WARNING;
        }
        return QualityStatus.OK;
    }

    private String generateSummary(QualityReportDto report) {
        if (report.getOverallStatus() == QualityStatus.OK) {
            return "All quality checks passed. Data is ready for submission.";
        }

        int errorCount = (int) report.getIssues().stream()
                .filter(i -> "ERROR".equals(i.getSeverity()))
                .count();
        int warningCount = (int) report.getIssues().stream()
                .filter(i -> "WARNING".equals(i.getSeverity()))
                .count();

        StringBuilder sb = new StringBuilder();
        if (errorCount > 0) {
            sb.append(errorCount).append(" error(s)");
        }
        if (warningCount > 0) {
            if (sb.length() > 0) sb.append(" and ");
            sb.append(warningCount).append(" warning(s)");
        }
        sb.append(" found. Please review the issues before submission.");
        return sb.toString();
    }
}
