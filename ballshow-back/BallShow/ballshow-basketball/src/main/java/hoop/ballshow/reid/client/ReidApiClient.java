package hoop.ballshow.reid.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.reid.domain.ReidApiResult;
import hoop.ballshow.reid.domain.ReidExplainVO;
import hoop.ballshow.reid.domain.ReidVideoApiResult;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import java.io.File;

@Component
public class ReidApiClient
{
    private static final int HEALTH_TIMEOUT_MS = 2_000;

    @Value("${reid.api.url:http://localhost:8000/reid/query}")
    private String reidApiUrl;

    @Value("${reid.api.mock:true}")
    private boolean mockMode;

    @Value("${reid.api.timeout:60000}")
    private int timeout;

    @Resource
    private RestTemplate restTemplate;

    @Resource(name = "reidVideoRestTemplate")
    private RestTemplate reidVideoRestTemplate;

    @Resource(name = "reidExplainRestTemplate")
    private RestTemplate reidExplainRestTemplate;

    private final RestTemplate healthRestTemplate = createHealthRestTemplate();

    public ReidApiResult query(byte[] imageBytes, int topK)
    {
        return createSearchSupport().query(imageBytes, topK);
    }

    public ReidVideoApiResult videoQuery(File videoFile, int frameInterval, int topK)
    {
        return createSearchSupport().videoQuery(videoFile, frameInterval, topK);
    }

    public ReidExplainVO explain(
        byte[] imageBytes,
        String filename,
        String method,
        Integer layer,
        Integer head,
        Double alpha
    )
    {
        return createExplainSupport().explain(imageBytes, filename, method, layer, head, alpha);
    }

    public JSONObject explainCompare(
        byte[] leftImageBytes,
        String leftFilename,
        byte[] rightImageBytes,
        String rightFilename,
        String method,
        Integer layer,
        Integer head,
        Double alpha
    )
    {
        return createExplainSupport().explainCompare(
            leftImageBytes,
            leftFilename,
            rightImageBytes,
            rightFilename,
            method,
            layer,
            head,
            alpha
        );
    }

    public ResponseEntity<byte[]> fetchExplainImage(String filename)
    {
        return createExplainSupport().fetchExplainImage(filename);
    }

    public boolean isMockMode()
    {
        return mockMode;
    }

    public boolean isAvailable()
    {
        if (mockMode)
        {
            return false;
        }

        try
        {
            ResponseEntity<String> response = healthRestTemplate.getForEntity(buildHealthUrl(), String.class);
            if (response.getStatusCode() != HttpStatus.OK || response.getBody() == null)
            {
                return false;
            }

            JSONObject health = JSON.parseObject(response.getBody());
            return health != null
                && "ok".equalsIgnoreCase(health.getString("status"))
                && health.getBooleanValue("reidReady");
        }
        catch (Exception e)
        {
            return false;
        }
    }

    private String buildHealthUrl()
    {
        if (reidApiUrl == null)
        {
            return "http://localhost:8000/health";
        }

        int reidPathIndex = reidApiUrl.indexOf("/reid");
        String baseUrl = reidPathIndex > 0 ? reidApiUrl.substring(0, reidPathIndex) : reidApiUrl;
        return baseUrl + "/health";
    }

    private RestTemplate createHealthRestTemplate()
    {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(HEALTH_TIMEOUT_MS);
        factory.setReadTimeout(HEALTH_TIMEOUT_MS);
        return new RestTemplate(factory);
    }

    private ReidSearchApiSupport createSearchSupport()
    {
        return new ReidSearchApiSupport(reidApiUrl, mockMode, restTemplate, reidVideoRestTemplate);
    }

    private ReidExplainApiSupport createExplainSupport()
    {
        return new ReidExplainApiSupport(reidApiUrl, mockMode, reidExplainRestTemplate);
    }
}
