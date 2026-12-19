package hoop.ballshow.reid.client;

import hoop.ballshow.reid.domain.ReidExplainVO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestTemplate;

import java.lang.reflect.Field;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReidApiClientTest
{
    @Mock
    private RestTemplate restTemplate;

    @Test
    void explain_shouldCallSingleImageExplainEndpointWhenMockDisabled() throws Exception
    {
        ReidApiClient client = new ReidApiClient();
        String responseBody = "{"
            + "\"image_url\":\"/reid/explain/image/demo_attention.jpg\","
            + "\"method\":\"rollout\","
            + "\"patch_rows\":16,"
            + "\"patch_cols\":8,"
            + "\"top_regions\":[{\"name\":\"上半身\",\"attention_score\":0.82}]"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "reidApiUrl", "http://localhost:8000/reid/query");
        setField(client, "restTemplate", restTemplate);
        when(restTemplate.exchange(
            eq("http://localhost:8000/reid/explain"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        ReidExplainVO result = client.explain(
            new byte[] {1, 2, 3},
            "query.png",
            "rollout",
            -1,
            null,
            0.45
        );

        assertEquals("/reid/explain/image/demo_attention.jpg", result.getImageUrl());
        assertEquals("rollout", result.getMethod());
        assertEquals(16, result.getPatchRows());
        assertEquals(8, result.getPatchCols());
        assertEquals(1, result.getTopRegions().size());
        assertEquals("上半身", result.getTopRegions().get(0).getName());
    }

    private void setField(Object target, String fieldName, Object value) throws Exception
    {
        Field field = ReidApiClient.class.getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
