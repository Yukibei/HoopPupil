package hoop.ballshow.web.core.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;

import java.net.InetSocketAddress;
import java.net.Proxy;

/**
 * RestTemplate configuration for algorithm service calls.
 */
@Configuration
public class RestTemplateConfig
{
    private static final int DEFAULT_CONNECT_TIMEOUT_MS = 5_000;
    private static final int DEFAULT_READ_TIMEOUT_MS = 60_000;
    private static final int VIDEO_READ_TIMEOUT_MS = 300_000;

    @Value("${ai-video.proxy.enabled:false}")
    private boolean proxyEnabled;

    @Value("${ai-video.proxy.host:}")
    private String proxyHost;

    @Value("${ai-video.proxy.port:0}")
    private int proxyPort;

    @Value("${pose.api.video.connect-timeout-ms:10000}")
    private int poseVideoConnectTimeoutMs;

    @Value("${pose.api.video.read-timeout-ms:300000}")
    private int poseVideoReadTimeoutMs;

    @Value("${pose.api.image.connect-timeout-ms:10000}")
    private int poseImageConnectTimeoutMs;

    @Value("${pose.api.image.read-timeout-ms:180000}")
    private int poseImageReadTimeoutMs;

    @Value("${scout.api.connect-timeout-ms:10000}")
    private int scoutConnectTimeoutMs;

    @Value("${scout.api.read-timeout-ms:180000}")
    private int scoutReadTimeoutMs;

    @Value("${reid.explain.connect-timeout-ms:10000}")
    private int reidExplainConnectTimeoutMs;

    @Value("${reid.explain.read-timeout-ms:180000}")
    private int reidExplainReadTimeoutMs;

    @Bean
    public RestTemplate restTemplate()
    {
        return createRestTemplate(DEFAULT_CONNECT_TIMEOUT_MS, DEFAULT_READ_TIMEOUT_MS);
    }

    @Bean(name = "poseVideoRestTemplate")
    public RestTemplate poseVideoRestTemplate()
    {
        return createRestTemplate(poseVideoConnectTimeoutMs, poseVideoReadTimeoutMs);
    }

    @Bean(name = "poseImageRestTemplate")
    public RestTemplate poseImageRestTemplate()
    {
        return createRestTemplate(poseImageConnectTimeoutMs, poseImageReadTimeoutMs);
    }

    @Bean(name = "scoutRestTemplate")
    public RestTemplate scoutRestTemplate()
    {
        return createRestTemplate(scoutConnectTimeoutMs, scoutReadTimeoutMs);
    }

    @Bean(name = "reidExplainRestTemplate")
    public RestTemplate reidExplainRestTemplate()
    {
        return createRestTemplate(reidExplainConnectTimeoutMs, reidExplainReadTimeoutMs);
    }

    @Bean(name = "reidVideoRestTemplate")
    public RestTemplate reidVideoRestTemplate()
    {
        return createRestTemplate(DEFAULT_CONNECT_TIMEOUT_MS, VIDEO_READ_TIMEOUT_MS);
    }

    private RestTemplate createRestTemplate(int connectTimeoutMs, int readTimeoutMs)
    {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);

        if (proxyEnabled && proxyHost != null && !proxyHost.isEmpty() && proxyPort > 0)
        {
            factory.setProxy(new Proxy(Proxy.Type.HTTP, new InetSocketAddress(proxyHost, proxyPort)));
        }

        return new RestTemplate(factory);
    }
}
