package hoop.ballshow.framework.aspectj;

import java.lang.reflect.Method;
import java.util.Collections;
import javax.servlet.http.HttpServletRequest;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.enums.LimitType;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.reflect.MethodSignature;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RateLimiterAspectTest
{
    @Mock
    private JoinPoint joinPoint;

    @Mock
    private MethodSignature signature;

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void getCombineKey_shouldPrefixIpWhenUsingIpLimit() throws Exception
    {
        RateLimiter rateLimiter = getRateLimiter("ipLimited");
        mockMethod("ipLimited");
        bindRequest("203.0.113.10");

        RateLimiterAspect aspect = new RateLimiterAspect();

        String key = aspect.getCombineKey(rateLimiter, joinPoint);

        assertEquals("rate_limit:203.0.113.10-" + DemoController.class.getName() + "-ipLimited", key);
    }

    @Test
    void getCombineKey_shouldPrefixUserIdWhenUsingUserLimit() throws Exception
    {
        RateLimiter rateLimiter = getRateLimiter("userLimited");
        mockMethod("userLimited");
        bindUser(88L, "tester");

        RateLimiterAspect aspect = new RateLimiterAspect();

        String key = aspect.getCombineKey(rateLimiter, joinPoint);

        assertEquals("rate_limit:88-" + DemoController.class.getName() + "-userLimited", key);
    }

    @Test
    void getCombineKey_shouldUseGlobalPrefixWhenUsingGlobalLimit() throws Exception
    {
        RateLimiter rateLimiter = getRateLimiter("globalLimited");
        mockMethod("globalLimited");

        RateLimiterAspect aspect = new RateLimiterAspect();

        String key = aspect.getCombineKey(rateLimiter, joinPoint);

        assertEquals("rate_limit:global-" + DemoController.class.getName() + "-globalLimited", key);
    }

    private void mockMethod(String name) throws Exception
    {
        Method method = DemoController.class.getDeclaredMethod(name);
        when(joinPoint.getSignature()).thenReturn(signature);
        when(signature.getMethod()).thenReturn(method);
    }

    private RateLimiter getRateLimiter(String name) throws Exception
    {
        return DemoController.class.getDeclaredMethod(name).getAnnotation(RateLimiter.class);
    }

    private void bindRequest(String remoteAddr)
    {
        HttpServletRequest request = new MockHttpServletRequest();
        ((MockHttpServletRequest) request).setRemoteAddr(remoteAddr);
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
    }

    private void bindUser(Long userId, String username)
    {
        SysUser user = new SysUser();
        user.setUserId(userId);
        user.setUserName(username);
        LoginUser loginUser = new LoginUser(userId, 1L, user, Collections.emptySet());
        UsernamePasswordAuthenticationToken authentication =
            new UsernamePasswordAuthenticationToken(loginUser, null, loginUser.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private static class DemoController
    {
        @RateLimiter(limitType = LimitType.IP)
        public void ipLimited()
        {
        }

        @RateLimiter(limitType = LimitType.USER)
        public void userLimited()
        {
        }

        @RateLimiter(limitType = LimitType.GLOBAL)
        public void globalLimited()
        {
        }
    }
}
