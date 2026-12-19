package hoop.ballshow.reid.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.reid.domain.ReidExplainVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

final class ReidExplainApiSupport
{
    private static final Logger log = LoggerFactory.getLogger(ReidExplainApiSupport.class);

    private final String reidApiUrl;
    private final boolean mockMode;
    private final RestTemplate restTemplate;

    ReidExplainApiSupport(String reidApiUrl, boolean mockMode, RestTemplate restTemplate)
    {
        this.reidApiUrl = reidApiUrl;
        this.mockMode = mockMode;
        this.restTemplate = restTemplate;
    }

    ReidExplainVO explain(
        byte[] imageBytes,
        String filename,
        String method,
        Integer layer,
        Integer head,
        Double alpha
    )
    {
        if (mockMode)
        {
            return buildMockExplainResult();
        }

        try
        {
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", createImageResource(imageBytes, resolveFilename(filename, "query.jpg")));
            addIfPresent(body, "method", method);
            addIfPresent(body, "layer", layer);
            addIfPresent(body, "head", head);
            addIfPresent(body, "alpha", alpha);

            ResponseEntity<String> response = restTemplate.exchange(
                buildServiceUrl("/reid/explain"),
                HttpMethod.POST,
                buildMultipartRequest(body),
                String.class
            );
            assertSuccessful(response, "Explain service");
            return JSON.parseObject(response.getBody(), ReidExplainVO.class);
        }
        catch (Exception e)
        {
            log.error("ReID explain request failed: {}", e.getMessage(), e);
            throw new RuntimeException("ReID explain service failed: " + e.getMessage(), e);
        }
    }

    JSONObject explainCompare(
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
        if (mockMode)
        {
            return buildMockExplainCompareResult();
        }

        try
        {
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("left_file", createImageResource(leftImageBytes, resolveFilename(leftFilename, "left.jpg")));
            body.add("right_file", createImageResource(rightImageBytes, resolveFilename(rightFilename, "right.jpg")));
            addIfPresent(body, "method", method);
            addIfPresent(body, "layer", layer);
            addIfPresent(body, "head", head);
            addIfPresent(body, "alpha", alpha);

            ResponseEntity<String> response = restTemplate.exchange(
                buildServiceUrl("/reid/explain/compare"),
                HttpMethod.POST,
                buildMultipartRequest(body),
                String.class
            );
            assertSuccessful(response, "Explain compare service");
            return JSON.parseObject(response.getBody());
        }
        catch (Exception e)
        {
            log.error("ReID explain compare request failed: {}", e.getMessage(), e);
            throw new RuntimeException("ReID explain compare service failed: " + e.getMessage(), e);
        }
    }

    ResponseEntity<byte[]> fetchExplainImage(String filename)
    {
        if (mockMode)
        {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new byte[0]);
        }

        try
        {
            HttpHeaders headers = new HttpHeaders();
            headers.setAccept(Arrays.asList(MediaType.IMAGE_JPEG, MediaType.IMAGE_PNG, MediaType.ALL));
            String imageUrl = UriComponentsBuilder
                .fromHttpUrl(buildServiceUrl("/reid/explain/image/{filename}"))
                .buildAndExpand(filename)
                .toUriString();
            return restTemplate.exchange(imageUrl, HttpMethod.GET, new HttpEntity<>(headers), byte[].class);
        }
        catch (Exception e)
        {
            log.error("ReID explain image fetch failed: {}", filename, e);
            throw new RuntimeException("ReID explain image fetch failed: " + e.getMessage(), e);
        }
    }

    private HttpEntity<MultiValueMap<String, Object>> buildMultipartRequest(MultiValueMap<String, Object> body)
    {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        return new HttpEntity<>(body, headers);
    }

    private void assertSuccessful(ResponseEntity<String> response, String serviceName)
    {
        if (!response.getStatusCode().is2xxSuccessful())
        {
            throw new IllegalStateException(serviceName + " returned " + response.getStatusCodeValue());
        }
    }

    private String buildServiceUrl(String path)
    {
        String trimmedApiUrl = reidApiUrl == null ? "" : reidApiUrl.trim();
        int reidPathIndex = trimmedApiUrl.indexOf("/reid/");
        if (reidPathIndex >= 0)
        {
            trimmedApiUrl = trimmedApiUrl.substring(0, reidPathIndex);
        }
        if (trimmedApiUrl.endsWith("/"))
        {
            trimmedApiUrl = trimmedApiUrl.substring(0, trimmedApiUrl.length() - 1);
        }
        String normalizedPath = path.startsWith("/") ? path : "/" + path;
        return trimmedApiUrl + normalizedPath;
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

    private String resolveFilename(String filename, String fallback)
    {
        return StringUtils.hasText(filename) ? filename : fallback;
    }

    private void addIfPresent(MultiValueMap<String, Object> body, String key, Object value)
    {
        if (value == null)
        {
            return;
        }
        if (value instanceof String && !StringUtils.hasText((String) value))
        {
            return;
        }
        body.add(key, value);
    }

    private ReidExplainVO buildMockExplainResult()
    {
        ReidExplainVO result = new ReidExplainVO();
        result.setImageUrl("");
        result.setMethod("rollout");
        result.setPatchRows(16);
        result.setPatchCols(8);

        List<ReidExplainVO.RegionAttentionItem> topRegions = new ArrayList<>();
        topRegions.add(buildMockRegion("upper_body", 0.82D));
        topRegions.add(buildMockRegion("left_shoulder", 0.66D));
        topRegions.add(buildMockRegion("jersey_area", 0.58D));
        result.setTopRegions(topRegions);
        return result;
    }

    private JSONObject buildMockExplainCompareResult()
    {
        JSONObject diffMetrics = new JSONObject();
        diffMetrics.put("overlap_ratio", 0.64);
        diffMetrics.put("attention_gap", 0.12);
        diffMetrics.put("evidence_score", 0.78);

        JSONObject diff = new JSONObject();
        diff.put("summary", "Mock explain compare summary");
        diff.put("focus_shift", "Left emphasizes upper body while right emphasizes jersey area.");
        diff.put("supports_match", true);
        diff.put("metrics", diffMetrics);
        diff.put("shared_regions", JSON.parseArray("[\"upper_body\",\"jersey_area\"]"));
        diff.put("left_only_regions", JSON.parseArray("[\"left_shoulder\"]"));
        diff.put("right_only_regions", JSON.parseArray("[\"lower_body\"]"));

        JSONObject left = new JSONObject();
        left.put("image_url", "");
        left.put("source_url", "");
        left.put("method", "rollout");
        left.put("patch_rows", 16);
        left.put("patch_cols", 8);
        left.put("top_regions", JSON.parseArray(
            "[{\"name\":\"upper_body\",\"attention_score\":0.82},{\"name\":\"left_shoulder\",\"attention_score\":0.66},{\"name\":\"jersey_area\",\"attention_score\":0.58}]"
        ));

        JSONObject right = new JSONObject();
        right.put("image_url", "");
        right.put("source_url", "");
        right.put("method", "rollout");
        right.put("patch_rows", 16);
        right.put("patch_cols", 8);
        right.put("top_regions", JSON.parseArray(
            "[{\"name\":\"jersey_area\",\"attention_score\":0.79},{\"name\":\"lower_body\",\"attention_score\":0.48},{\"name\":\"upper_body\",\"attention_score\":0.44}]"
        ));

        JSONObject result = new JSONObject();
        result.put("left", left);
        result.put("right", right);
        result.put("diff", diff);
        return result;
    }

    private ReidExplainVO.RegionAttentionItem buildMockRegion(String name, Double attentionScore)
    {
        ReidExplainVO.RegionAttentionItem item = new ReidExplainVO.RegionAttentionItem();
        item.setName(name);
        item.setAttentionScore(attentionScore);
        return item;
    }
}
