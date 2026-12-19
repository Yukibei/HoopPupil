package hoop.ballshow.pose.client.support;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;

public final class PoseApiHttpSupport
{
    private final String poseApiUrl;
    private final String algorithmServiceBaseUrl;
    private final RestTemplate restTemplate;
    private final RestTemplate poseImageRestTemplate;
    private final RestTemplate poseVideoRestTemplate;

    public PoseApiHttpSupport(
        String poseApiUrl,
        String algorithmServiceBaseUrl,
        RestTemplate restTemplate,
        RestTemplate poseImageRestTemplate,
        RestTemplate poseVideoRestTemplate
    )
    {
        this.poseApiUrl = poseApiUrl;
        this.algorithmServiceBaseUrl = algorithmServiceBaseUrl;
        this.restTemplate = restTemplate;
        this.poseImageRestTemplate = poseImageRestTemplate;
        this.poseVideoRestTemplate = poseVideoRestTemplate;
    }

    public ResponseEntity<String> postImage(String path, byte[] fileBytes)
    {
        return postMultipart(resolveImageRestTemplate(), path, fileBytes, "upload.jpg", null);
    }

    public ResponseEntity<String> postVideo(String path, byte[] fileBytes)
    {
        return postMultipart(resolveVideoRestTemplate(), path, fileBytes, "upload.mp4", null);
    }

    public ResponseEntity<String> postVideo(String path, byte[] fileBytes, MultiValueMap<String, Object> extraFields)
    {
        return postMultipart(resolveVideoRestTemplate(), path, fileBytes, "upload.mp4", extraFields);
    }

    public ResponseEntity<String> postJson(String path, String jsonBody)
    {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<String> requestEntity = new HttpEntity<>(jsonBody, headers);
        ResponseEntity<String> response = restTemplate.exchange(
            buildPoseUrl(path),
            HttpMethod.POST,
            requestEntity,
            String.class
        );
        assertSuccessful(response);
        return response;
    }

    private ResponseEntity<String> postMultipart(
        RestTemplate requestTemplate,
        String path,
        byte[] fileBytes,
        String filename,
        MultiValueMap<String, Object> extraFields
    )
    {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", createFileResource(fileBytes, filename));
        if (extraFields != null)
        {
            body.addAll(extraFields);
        }

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = requestTemplate.exchange(
            buildPoseUrl(path),
            HttpMethod.POST,
            requestEntity,
            String.class
        );
        assertSuccessful(response);
        return response;
    }

    private RestTemplate resolveVideoRestTemplate()
    {
        return poseVideoRestTemplate != null ? poseVideoRestTemplate : restTemplate;
    }

    private RestTemplate resolveImageRestTemplate()
    {
        return poseImageRestTemplate != null ? poseImageRestTemplate : restTemplate;
    }

    private ByteArrayResource createFileResource(byte[] fileBytes, String filename)
    {
        return new ByteArrayResource(fileBytes)
        {
            @Override
            public String getFilename()
            {
                return filename;
            }
        };
    }

    private void assertSuccessful(ResponseEntity<String> response)
    {
        if (!response.getStatusCode().is2xxSuccessful())
        {
            throw new RuntimeException("Algorithm service returned " + response.getStatusCode());
        }
    }

    private String buildPoseUrl(String path)
    {
        String baseUrl = poseApiUrl;
        if (!StringUtils.hasText(baseUrl))
        {
            baseUrl = joinUrl(algorithmServiceBaseUrl, "/pose");
        }
        return joinUrl(baseUrl, path);
    }

    private String joinUrl(String baseUrl, String path)
    {
        String normalizedBase = StringUtils.hasText(baseUrl) ? baseUrl.trim() : "http://localhost:8000";
        String normalizedPath = path.startsWith("/") ? path : "/" + path;
        if (normalizedBase.endsWith("/"))
        {
            normalizedBase = normalizedBase.substring(0, normalizedBase.length() - 1);
        }
        return normalizedBase + normalizedPath;
    }
}
