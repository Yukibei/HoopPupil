package hoop.ballshow.framework.interceptor.impl;

import java.lang.reflect.Method;
import java.util.concurrent.TimeUnit;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import hoop.ballshow.common.annotation.IdempotentToken;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.exception.ServiceException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.method.HandlerMethod;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class IdempotentTokenInterceptorTest
{
    @Mock
    private RedisCache redisCache;

    @InjectMocks
    private IdempotentTokenInterceptor interceptor;

    @Test
    void preHandle_shouldRejectWhenRequestHeaderMissing()
    {
        HandlerMethod handler = handlerMethod("submit");
        HttpServletRequest request = new MockHttpServletRequest();
        HttpServletResponse response = new MockHttpServletResponse();

        assertThrows(ServiceException.class, () -> interceptor.preHandle(request, response, handler));

        verify(redisCache, never()).setIfAbsent(anyString(), anyString(), anyLong(), eq(TimeUnit.SECONDS));
    }

    @Test
    void preHandle_shouldRejectWhenTokenAlreadyConsumed() throws Exception
    {
        HandlerMethod handler = handlerMethod("submit");
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Idempotent-Token", "token-1");
        HttpServletResponse response = new MockHttpServletResponse();
        when(redisCache.setIfAbsent("idempotent:token-1", "1", 30L, TimeUnit.SECONDS)).thenReturn(false);

        assertThrows(ServiceException.class, () -> interceptor.preHandle(request, response, handler));
    }

    @Test
    void preHandle_shouldAllowWhenTokenFirstSeen() throws Exception
    {
        HandlerMethod handler = handlerMethod("submit");
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Idempotent-Token", "token-1");
        HttpServletResponse response = new MockHttpServletResponse();
        when(redisCache.setIfAbsent("idempotent:token-1", "1", 30L, TimeUnit.SECONDS)).thenReturn(true);

        boolean allowed = interceptor.preHandle(request, response, handler);

        assertTrue(allowed);
    }

    private HandlerMethod handlerMethod(String methodName)
    {
        try
        {
            Method method = DemoController.class.getDeclaredMethod(methodName);
            return new HandlerMethod(new DemoController(), method);
        }
        catch (NoSuchMethodException e)
        {
            throw new IllegalStateException(e);
        }
    }

    private static class DemoController
    {
        @IdempotentToken
        public void submit()
        {
        }
    }
}
