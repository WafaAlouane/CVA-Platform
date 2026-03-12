package tn.cva.platform.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO representing a quality report for ActivityData.
 * Contains validation results for ventilation requirements and data consistency.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class QualityReportDto {

    private Long activityDataId;
    private String fluxName;
    private String status;
    
    /**
     * Overall quality status: OK, WARNING, or ERROR
     */
    private QualityStatus overallStatus;
    
    /**
     * Tolerance used for sum validation (percentage, e.g., 0.5 = 0.5%)
     */
    private BigDecimal tolerance;
    
    /**
     * L0 national value
     */
    private BigDecimal valueL0;
    
    /**
     * Individual dimension validations
     */
    private DimensionValidation l1Validation;
    private DimensionValidation l2Validation;
    private DimensionValidation l3Validation;
    private DimensionValidation l4Validation;
    
    /**
     * List of all validation issues found
     */
    private List<ValidationIssue> issues = new ArrayList<>();
    
    /**
     * Summary message
     */
    private String summary;

    public enum QualityStatus {
        OK,       // All validations passed
        WARNING,  // Some non-critical issues
        ERROR     // Critical validation failures
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DimensionValidation {
        private String dimension;        // L1, L2, L3, L4
        private boolean required;        // Is this dimension required?
        private boolean hasData;         // Does data exist for this dimension?
        private int lineCount;           // Number of ventilation lines
        private BigDecimal sumValue;     // Sum of ventilation values
        private BigDecimal difference;   // Difference from L0
        private BigDecimal percentageDiff; // Percentage difference from L0
        private boolean sumValid;        // Is the sum within tolerance?
        private boolean hasDuplicates;   // Are there duplicate references?
        private QualityStatus status;    // Status for this dimension
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ValidationIssue {
        private String code;             // Error/warning code
        private String severity;         // ERROR, WARNING, INFO
        private String dimension;        // Which dimension (L1, L2, L3, L4) or null
        private String message;          // Human-readable message
        private String messageFr;        // French message
    }
}
