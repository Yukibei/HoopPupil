package hoop.ballshow.ai.assistant.graph;

import hoop.ballshow.common.exception.ServiceException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

@Component
public class ReportGraphClient
{
    private final RestTemplate http;
    private final String endpoint;
    private final String token;
    private final String tokenFile;

    public ReportGraphClient(@Value("${BALLSHOW_AGENT_PORT:18001}") int port,
                             @Value("${BALLSHOW_AGENT_TOKEN:}") String token,
                             @Value("${BALLSHOW_AGENT_TOKEN_FILE:}") String tokenFile)
    {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(1000);
        factory.setReadTimeout(4000);
        http = new RestTemplate(factory);
        endpoint = "http://127.0.0.1:" + port + "/runs";
        this.token = token;
        this.tokenFile = tokenFile;
    }

    public Snapshot start(String id, String workflow)
    {
        return request(id, "", new Start(id, workflow));
    }

    public Snapshot read(String id)
    {
        return request(id, "/" + id, null);
    }

    public Snapshot advance(Snapshot current, String outcome)
    {
        return request(current.runId, "/" + current.runId + "/resume", new Resume(current, outcome));
    }

    private Snapshot request(String id, String path, Object body)
    {
        try
        {
            HttpHeaders headers = new HttpHeaders();
            String key = token.isEmpty() && !tokenFile.isEmpty()
                ? new String(Files.readAllBytes(Paths.get(tokenFile)), StandardCharsets.US_ASCII).trim() : token;
            if (key.length() < 32) throw new ServiceException("尚未配置图服务认证");
            headers.setBearerAuth(key);
            Snapshot result = http.exchange(endpoint + path, body == null ? HttpMethod.GET : HttpMethod.POST,
                new HttpEntity<>(body, headers), Snapshot.class).getBody();
            if (result == null || !id.equals(result.runId) || result.revision < 0 || result.outcome == null
                || (result.step == null) != (result.interruptId == null))
                throw new ServiceException("图服务返回的任务状态无效");
            return result;
        }
        catch (IOException | RestClientException error)
        {
            throw new ServiceException("任务状态尚未同步，请稍后继续，不要重复提交");
        }
    }

    public static class Snapshot
    {
        public String runId;
        public int revision = -1;
        public String step;
        public String interruptId;
        public String outcome;
    }

    private static class Start
    {
        public final String runId;
        public final String workflow;
        Start(String id, String type) { runId = id; workflow = type; }
    }

    private static class Resume
    {
        public final int revision;
        public final String interruptId;
        public final String outcome;

        Resume(Snapshot current, String result)
        {
            revision = current.revision;
            interruptId = current.interruptId;
            outcome = result;
        }
    }
}
