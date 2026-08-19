package tn.cva.platform.dto;

import lombok.Data;

@Data
public class DashboardStatsDto {
    private long totalData;
    private long draft;
    private long submitted;
    private long validated;
    private long rejected;
    private long activeCampaigns;
}
