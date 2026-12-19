package hoop.ballshow.basketball.venue.service.client;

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
import java.util.Map;

/**
 * 赛事资讯远端抓取客户端。
 * 复用 RestTemplate 实例，避免每次请求重建连接。
 */
@Component
public class NewsRemoteClient
{
    @Value("${ballshow.reid-service-url:http://localhost:8000}")
    private String reidServiceUrl;

    /** feed 接口用（短超时） */
    private RestTemplate feedTemplate;

    /** summary 接口用（长超时，AI 摘要耗时较高） */
    private RestTemplate summaryTemplate;

    @PostConstruct
    private void init()
    {
        this.feedTemplate = buildRestTemplate(10_000, 30_000);
        this.summaryTemplate = buildRestTemplate(10_000, 90_000);
    }

    public Map<String, Object> fetchFeed(Integer limit, String source)
    {
        String url = reidServiceUrl + "/news/feed?limit=" + limit;
        if (source != null && !source.isEmpty())
        {
            url += "&source=" + UriUtils.encode(source, StandardCharsets.UTF_8);
        }
        ResponseEntity<Map<String, Object>> response = feedTemplate.exchange(
            url, HttpMethod.GET, null,
            new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        Map<String, Object> body = response.getBody();
        return body != null ? body : Collections.emptyMap();
    }

    public Map<String, Object> fetchArticle(String source, String articleUrl)
    {
        String url = reidServiceUrl + "/news/article?source="
            + UriUtils.encode(source, StandardCharsets.UTF_8)
            + "&url=" + UriUtils.encode(articleUrl, StandardCharsets.UTF_8);
        ResponseEntity<Map<String, Object>> response = feedTemplate.exchange(
            url, HttpMethod.GET, null,
            new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        Map<String, Object> body = response.getBody();
        return body != null ? body : Collections.emptyMap();
    }

    public Map<String, Object> fetchSummary(String articleUrl)
    {
        return fetchSummary(articleUrl, null, null);
    }

    public Map<String, Object> fetchSummary(String articleUrl, String title, String content)
    {
        String url = reidServiceUrl + "/news/summary?url="
            + UriUtils.encode(articleUrl, StandardCharsets.UTF_8);
        String normalizedTitle = normalizeSeedParam(title, 120);
        String normalizedContent = normalizeSeedParam(content, 320);
        if (!normalizedTitle.isEmpty())
        {
            url += "&title=" + UriUtils.encode(normalizedTitle, StandardCharsets.UTF_8);
        }
        if (!normalizedContent.isEmpty())
        {
            url += "&content=" + UriUtils.encode(normalizedContent, StandardCharsets.UTF_8);
        }
        ResponseEntity<Map<String, Object>> response = summaryTemplate.exchange(
            url, HttpMethod.GET, null,
            new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        Map<String, Object> body = response.getBody();
        return body != null ? body : Collections.emptyMap();
    }

    private static RestTemplate buildRestTemplate(int connectTimeout, int readTimeout)
    {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeout);
        factory.setReadTimeout(readTimeout);
        return new RestTemplate(factory);
    }

    private static String normalizeSeedParam(String value, int maxLength)
    {
        if (value == null)
        {
            return "";
        }

        String normalized = value.trim().replaceAll("\\s+", " ");
        if (normalized.isEmpty())
        {
            return "";
        }
        if (normalized.length() <= maxLength)
        {
            return normalized;
        }
        return normalized.substring(0, maxLength);
    }
}
