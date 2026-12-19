package hoop.ballshow.dashboard.service.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriUtils;

import javax.annotation.PostConstruct;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * NBA standings remote client.
 */
@Component
public class NbaStatsRemoteClient
{
    @Value("${ballshow.reid-service-url:http://localhost:8000}")
    private String reidServiceUrl;

    private RestTemplate restTemplate;

    @PostConstruct
    private void init()
    {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(30_000);
        this.restTemplate = new RestTemplate(factory);
    }

    public Map<String, Object> fetchStandings(String season)
    {
        return fetchMap("/nba/standings", season);
    }

    public Map<String, Object> fetchSpotlights(String season)
    {
        return fetchMap("/nba/spotlights", season);
    }

    public List<Map<String, Object>> searchPlayer(String name)
    {
        String url = new StringBuilder(reidServiceUrl)
            .append("/nba/player/search?name=")
            .append(UriUtils.encode(name, StandardCharsets.UTF_8))
            .toString();
        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
            url,
            HttpMethod.GET,
            null,
            new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        Map<String, Object> body = response.getBody();
        if (body == null)
        {
            return Collections.emptyList();
        }
        Object players = body.get("players");
        return players instanceof List ? (List<Map<String, Object>>) players : Collections.emptyList();
    }

    private Map<String, Object> fetchMap(String path, String season)
    {
        StringBuilder urlBuilder = new StringBuilder(reidServiceUrl).append(path);
        if (season != null && !season.isEmpty())
        {
            urlBuilder
                .append("?season=")
                .append(UriUtils.encode(season, StandardCharsets.UTF_8));
        }
        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
            urlBuilder.toString(),
            HttpMethod.GET,
            null,
            new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        Map<String, Object> body = response.getBody();
        return body == null ? Collections.<String, Object>emptyMap() : body;
    }
}
