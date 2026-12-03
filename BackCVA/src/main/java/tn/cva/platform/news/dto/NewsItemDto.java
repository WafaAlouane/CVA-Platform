package tn.cva.platform.news.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Miroir exact d'un element du JSON retourne par GET /news/latest sur
 * ai-service. Les noms de champs (snake_case) sont conserves tels quels
 * pour rester fidele au contrat expose par le service Python.
 */
@Data
public class NewsItemDto {

    private Long id;
    private String title;
    private String url;
    private String source;
    private String category;

    @JsonProperty("ipcc_sector_id")
    private Long ipccSectorId;

    private String summary;

    @JsonProperty("is_significant")
    private boolean significant;

    @JsonProperty("published_at")
    private LocalDateTime publishedAt;

    @JsonProperty("fetched_at")
    private LocalDateTime fetchedAt;
}
