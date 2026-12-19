package hoop.ballshow.market.client;

import com.alibaba.fastjson2.JSON;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.io.IOException;
import java.util.Map;

@Component
public class ShoeVerifyClient
{
    private static final Logger log = LoggerFactory.getLogger(ShoeVerifyClient.class);

    @Value("${shoe.verify.api.url:http://localhost:8000/api/verify/shoe}")
    private String verifyApiUrl;

    @Resource
    private RestTemplate restTemplate;

    @SuppressWarnings("unchecked")
    public Map<String, Object> verify(MultipartFile[] files)
    {
        if (files == null || files.length == 0)
        {
            return null;
        }

        try
        {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            for (int i = 0; i < files.length; i++)
            {
                MultipartFile file = files[i];
                if (file == null || file.isEmpty())
                {
                    continue;
                }

                byte[] imageBytes = file.getBytes();
                String filename = file.getOriginalFilename();
                if (i == 0)
                {
                    body.add("file", toResource(imageBytes, filename));
                }
                body.add("files", toResource(imageBytes, filename));
            }

            if (body.isEmpty())
            {
                return null;
            }

            HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.exchange(verifyApiUrl, HttpMethod.POST, entity, String.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null)
            {
                return JSON.parseObject(response.getBody(), Map.class);
            }

            log.warn("Shoe verify API returned unexpected status: {}", response.getStatusCode());
        }
        catch (IOException ex)
        {
            log.error("Failed to read upload bytes for shoe verify", ex);
        }
        catch (Exception ex)
        {
            log.error("Failed to call shoe verify API: {}", ex.getMessage(), ex);
        }
        return null;
    }

    private ByteArrayResource toResource(byte[] content, String filename)
    {
        final String safeFilename = filename == null || filename.trim().isEmpty() ? "shoe-image.jpg" : filename;
        return new ByteArrayResource(content)
        {
            @Override
            public String getFilename()
            {
                return safeFilename;
            }
        };
    }
}
