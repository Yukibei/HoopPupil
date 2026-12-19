package hoop.ballshow.web.controller.reid;

import hoop.ballshow.reid.service.IBballReidTaskService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.multipart.MultipartFile;

import java.lang.reflect.Method;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@ExtendWith(MockitoExtension.class)
class ReidControllerTest
{
    @Mock
    private IBballReidTaskService reidTaskService;

    @InjectMocks
    private ReidController controller;

    @Test
    void shouldExposeSingleExplainEndpoint() throws Exception
    {
        Method method = ReidController.class.getDeclaredMethod(
            "explain",
            MultipartFile.class,
            String.class,
            Integer.class,
            Integer.class,
            Double.class
        );

        PostMapping mapping = method.getAnnotation(PostMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/explain"}, mapping.value());
    }

    @Test
    void shouldExposeExplainCompareEndpoint() throws Exception
    {
        Method method = ReidController.class.getDeclaredMethod(
            "explainCompare",
            MultipartFile.class,
            MultipartFile.class,
            String.class,
            Integer.class,
            Integer.class,
            Double.class
        );

        PostMapping mapping = method.getAnnotation(PostMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/explain/compare"}, mapping.value());
    }

    @Test
    void shouldExposeExplainImageProxyEndpoint() throws Exception
    {
        Method method = ReidController.class.getDeclaredMethod("getExplainImage", String.class);

        GetMapping mapping = method.getAnnotation(GetMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/explain/image/{filename}"}, mapping.value());
    }
}

