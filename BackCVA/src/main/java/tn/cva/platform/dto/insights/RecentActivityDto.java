package tn.cva.platform.dto.insights;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import tn.cva.platform.domain.enums.DataStatus;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecentActivityDto {
    private String fluxName;
    private DataStatus status;
    private LocalDateTime occurredAt;
    private String actorName;
}
