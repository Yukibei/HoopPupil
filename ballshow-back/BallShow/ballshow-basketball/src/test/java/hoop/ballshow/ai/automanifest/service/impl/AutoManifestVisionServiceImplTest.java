package hoop.ballshow.ai.automanifest.service.impl;

import hoop.ballshow.ai.automanifest.client.VisionModelClient;
import hoop.ballshow.ai.automanifest.dto.AutoManifestDomElement;
import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionRequest;
import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionResponse;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AutoManifestVisionServiceImplTest
{
    @Test
    void perceive_shouldParseVisionJson()
    {
        AutoManifestVisionServiceImpl service = new AutoManifestVisionServiceImpl();
        ReflectionTestUtils.setField(service, "visionModelClient", new StubVisionModelClient());

        AutoManifestVisionResponse response = service.perceive(buildRequest());

        assertEquals("ok", response.getStatus());
        assertEquals("mock-vision", response.getModel());
        assertEquals("按钮和上传区清晰可见", response.getPageSummary());
        assertEquals(1, response.getElements().size());
        assertEquals("start", response.getElements().get(0).getKey());
    }

    @Test
    void perceive_shouldReturnErrorsWhenPayloadInvalid()
    {
        AutoManifestVisionServiceImpl service = new AutoManifestVisionServiceImpl();
        ReflectionTestUtils.setField(service, "visionModelClient", new StubVisionModelClient());

        AutoManifestVisionResponse response = service.perceive(new AutoManifestVisionRequest());

        assertEquals("failed", response.getStatus());
        assertTrue(response.getErrors().contains("url 不能为空"));
        assertTrue(response.getErrors().contains("screenshotBase64 不能为空"));
    }

    private AutoManifestVisionRequest buildRequest()
    {
        AutoManifestDomElement element = new AutoManifestDomElement();
        element.setKey("start");
        element.setRole("button");
        element.setLabel("开始分析");

        AutoManifestVisionRequest request = new AutoManifestVisionRequest();
        request.setUrl("http://localhost/scout");
        request.setScreenshotBase64("abc");
        request.setDomSnapshot("<body><button>开始分析</button>");
        request.setDomElements(Collections.singletonList(element));
        return request;
    }

    private static class StubVisionModelClient implements VisionModelClient
    {
        @Override
        public String analyzePage(AutoManifestVisionRequest request)
        {
            return "{"
                + "\"status\":\"ok\","
                + "\"pageSummary\":\"按钮和上传区清晰可见\","
                + "\"elements\":[{\"key\":\"start\",\"role\":\"button\",\"label\":\"开始分析\"}],"
                + "\"errors\":[]"
                + "}";
        }

        @Override
        public String getModelName()
        {
            return "mock-vision";
        }
    }
}
