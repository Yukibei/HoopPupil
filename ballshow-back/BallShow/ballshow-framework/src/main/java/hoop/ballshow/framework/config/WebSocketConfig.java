package hoop.ballshow.framework.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * WebSocket STOMP 配置
 *
 * @author yuki
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer
{
    @Autowired
    private WebSocketAuthInterceptor webSocketAuthInterceptor;

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry)
    {
        // 服务端推送目的地前缀：/topic（广播）, /queue（点对点）
        registry.enableSimpleBroker("/topic", "/queue");
        // 客户端发送目的地前缀
        registry.setApplicationDestinationPrefixes("/app");
        // 用户私有目的地前缀（配合 convertAndSendToUser）
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry)
    {
        // H5/浏览器走 SockJS 兼容链路。
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .withSockJS();

        // App 走原生 STOMP WebSocket，避开 SockJS open-frame 与部分基座兼容问题。
        registry.addEndpoint("/ws-native")
                .setAllowedOriginPatterns("*");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration)
    {
        // 注册认证拦截器，在 STOMP CONNECT 时进行 JWT 校验
        registration.interceptors(webSocketAuthInterceptor);
    }
}
