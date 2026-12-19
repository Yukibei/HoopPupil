package hoop.ballshow.framework.interceptor.impl;

import java.lang.reflect.Method;
import java.util.concurrent.TimeUnit;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import hoop.ballshow.common.annotation.IdempotentToken;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 基于请求头的一次性幂等拦截器。
 */
@Component
public class IdempotentTokenInterceptor implements HandlerInterceptor
{
    private static final String IDEMPOTENT_KEY_PREFIX = "idempotent:";

    @Autowired
    private RedisCache redisCache;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
    {
        if (!(handler instanceof HandlerMethod))
        {
            return true;
        }

        HandlerMethod handlerMethod = (HandlerMethod) handler;
        Method method = handlerMethod.getMethod();
        IdempotentToken annotation = method.getAnnotation(IdempotentToken.class);
        if (annotation == null)
        {
            return true;
        }

        String token = request.getHeader(annotation.headerName());
        if (StringUtils.isEmpty(token))
        {
            throw new ServiceException("缺少幂等 Token");
        }

        String redisKey = IDEMPOTENT_KEY_PREFIX + token;
        boolean acquired = redisCache.setIfAbsent(redisKey, "1", annotation.expireSeconds(), TimeUnit.SECONDS);
        if (!acquired)
        {
            throw new ServiceException("请勿重复提交");
        }
        return true;
    }
}
