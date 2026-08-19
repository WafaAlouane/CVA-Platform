package tn.cva.platform.news.dto;

import lombok.Data;

import java.util.List;

/**
 * Miroir exact de la reponse JSON de GET /news/latest sur ai-service
 * ({@code {"items": [...], "count": N}}).
 */
@Data
public class NewsListResponseDto {

    private List<NewsItemDto> items;
    private int count;
}
