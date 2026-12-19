package hoop.ballshow.dashboard.service.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.annotation.PostConstruct;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * NBA 赛程远端抓取客户端。
 */
@Component
public class NbaScheduleRemoteClient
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

    /** 获取今日赛程 */
    public List<Map<String, Object>> fetchTodaySchedule()
    {
        return fetchSchedule(null);
    }

    /** 获取指定日期赛程，date 格式 YYYY-MM-DD */
    public List<Map<String, Object>> fetchScheduleByDate(String date)
    {
        return fetchSchedule(date);
    }

    private List<Map<String, Object>> fetchSchedule(String date)
    {
        String url = reidServiceUrl + "/nba/schedule";
        if (date != null && !date.isEmpty())
        {
            url += "?date=" + date;
        }
        ResponseEntity<List<Map<String, Object>>> response = restTemplate.exchange(
            url, HttpMethod.GET, null,
            new ParameterizedTypeReference<List<Map<String, Object>>>() {}
        );
        List<Map<String, Object>> body = response.getBody();
        return body == null ? Collections.emptyList() : body;
    }
}
