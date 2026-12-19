package hoop.ballshow.reid.client;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.reid.domain.ReidApiResult;
import hoop.ballshow.reid.domain.ReidVideoApiResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.io.File;
import java.util.ArrayList;
import java.util.List;

final class ReidSearchApiSupport
{
    private static final Logger log = LoggerFactory.getLogger(ReidSearchApiSupport.class);

    private final String reidApiUrl;
    private final boolean mockMode;
    private final RestTemplate restTemplate;
    private final RestTemplate videoRestTemplate;

    ReidSearchApiSupport(String reidApiUrl, boolean mockMode, RestTemplate restTemplate, RestTemplate videoRestTemplate)
    {
        this.reidApiUrl = reidApiUrl;
        this.mockMode = mockMode;
        this.restTemplate = restTemplate;
        this.videoRestTemplate = videoRestTemplate;
    }

    ReidApiResult query(byte[] imageBytes, int topK)
    {
        if (mockMode)
        {
            return buildMockResult(topK);
        }

        try
        {
            HttpEntity<MultiValueMap<String, Object>> requestEntity = buildImageSearchRequest(imageBytes, topK);
            long startTime = System.currentTimeMillis();
            ResponseEntity<String> response = restTemplate.exchange(reidApiUrl, HttpMethod.POST, requestEntity, String.class);
            long costMs = System.currentTimeMillis() - startTime;

            if (response.getStatusCode() != HttpStatus.OK)
            {
                log.error("ReID search returned non-OK status: {}", response.getStatusCode());
                return buildErrorResult("Algorithm service returned " + response.getStatusCode());
            }

            ReidApiResult result = JSON.parseObject(response.getBody(), ReidApiResult.class);
            if (result.getCostMs() == null)
            {
                result.setCostMs((int) costMs);
            }
            log.info("ReID search succeeded, costMs={}, resultCount={}", costMs,
                result.getResults() != null ? result.getResults().size() : 0);
            return result;
        }
        catch (Exception e)
        {
            log.error("ReID search request failed: {}", e.getMessage(), e);
            return buildErrorResult("Algorithm service call failed: " + e.getMessage());
        }
    }

    ReidVideoApiResult videoQuery(File videoFile, int frameInterval, int topK)
    {
        if (mockMode)
        {
            return buildMockVideoResult();
        }

        try
        {
            HttpEntity<MultiValueMap<String, Object>> requestEntity = buildVideoSearchRequest(videoFile, frameInterval, topK);
            long startTime = System.currentTimeMillis();
            ResponseEntity<String> response = videoRestTemplate.exchange(
                buildVideoQueryUrl(),
                HttpMethod.POST,
                requestEntity,
                String.class
            );
            long costMs = System.currentTimeMillis() - startTime;

            if (response.getStatusCode() != HttpStatus.OK)
            {
                log.error("ReID video search returned non-OK status: {}", response.getStatusCode());
                return null;
            }

            ReidVideoApiResult result = JSON.parseObject(response.getBody(), ReidVideoApiResult.class);
            log.info("ReID video search succeeded, costMs={}, totalFrames={}", costMs,
                result.getTotalFrames() != null ? result.getTotalFrames() : 0);
            return result;
        }
        catch (Exception e)
        {
            log.error("ReID video search request failed: {}", e.getMessage(), e);
            return null;
        }
    }

    private HttpEntity<MultiValueMap<String, Object>> buildImageSearchRequest(byte[] imageBytes, int topK)
    {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", createImageResource(imageBytes, "query.jpg"));
        body.add("top_k", topK);
        return new HttpEntity<>(body, headers);
    }

    private HttpEntity<MultiValueMap<String, Object>> buildVideoSearchRequest(File videoFile, int frameInterval, int topK)
    {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new FileSystemResource(videoFile));
        body.add("frame_interval", frameInterval);
        body.add("top_k", topK);
        return new HttpEntity<>(body, headers);
    }

    private String buildVideoQueryUrl()
    {
        return reidApiUrl.replace("/reid/query", "/reid/video/query");
    }

    private ByteArrayResource createImageResource(byte[] imageBytes, String filename)
    {
        return new ByteArrayResource(imageBytes)
        {
            @Override
            public String getFilename()
            {
                return filename;
            }
        };
    }

    private ReidVideoApiResult buildMockVideoResult()
    {
        log.info("[MockMode] return empty ReID video result");
        ReidVideoApiResult result = new ReidVideoApiResult();
        result.setFrames(new ArrayList<>());
        result.setTotalFrames(0);
        result.setCostMs(0);
        return result;
    }

    private ReidApiResult buildMockResult(int topK)
    {
        log.info("[MockMode] return mock ReID result, topK={}", topK);
        ReidApiResult result = new ReidApiResult();
        result.setCostMs(25);
        result.setMock(true);

        List<ReidApiResult.MatchItem> items = new ArrayList<>();
        String[] mockImgIds = {"img_001", "img_002", "img_003", "img_004", "img_005",
            "img_006", "img_007", "img_008", "img_009", "img_010"};
        double[] mockScores = {0.98, 0.95, 0.92, 0.89, 0.85, 0.82, 0.78, 0.75, 0.71, 0.68};

        for (int i = 0; i < Math.min(topK, mockImgIds.length); i++)
        {
            ReidApiResult.MatchItem item = new ReidApiResult.MatchItem();
            item.setImgId(mockImgIds[i]);
            item.setScore(mockScores[i]);
            items.add(item);
        }
        result.setResults(items);
        return result;
    }

    private ReidApiResult buildErrorResult(String errorMsg)
    {
        ReidApiResult result = new ReidApiResult();
        result.setResults(new ArrayList<>());
        result.setCostMs(0);
        return result;
    }
}
