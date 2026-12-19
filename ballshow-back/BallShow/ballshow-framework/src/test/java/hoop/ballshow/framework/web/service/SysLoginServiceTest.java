package hoop.ballshow.framework.web.service;

import java.lang.reflect.Constructor;
import java.util.Collections;
import java.util.Date;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.exception.user.UserPasswordNotMatchException;
import hoop.ballshow.common.utils.spring.SpringUtils;
import hoop.ballshow.framework.manager.AsyncManager;
import hoop.ballshow.framework.web.service.dto.LoginTokenPair;
import hoop.ballshow.system.service.ISysConfigService;
import hoop.ballshow.system.service.ISysUserService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.config.ConfigurableListableBeanFactory;
import org.springframework.context.MessageSource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SysLoginServiceTest
{
    @Mock
    private TokenService tokenService;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private RedisCache redisCache;

    @Mock
    private ISysUserService userService;

    @Mock
    private ISysConfigService configService;

    @Mock
    private SysPermissionService permissionService;

    @Mock
    private ConfigurableListableBeanFactory beanFactory;

    @Mock
    private ScheduledExecutorService scheduledExecutorService;

    @Mock
    private MessageSource messageSource;

    @InjectMocks
    private SysLoginService sysLoginService;

    @BeforeEach
    void setUp() throws Exception
    {
        when(configService.selectCaptchaEnabled()).thenReturn(false);
        when(beanFactory.getBean("scheduledExecutorService")).thenReturn(scheduledExecutorService);
        Mockito.lenient().when(beanFactory.getBean(MessageSource.class)).thenReturn(messageSource);
        Mockito.lenient().when(messageSource.getMessage(any(String.class), any(Object[].class), any()))
            .thenAnswer(invocation -> invocation.getArgument(0));

        ReflectionTestUtils.setField(SpringUtils.class, "beanFactory", beanFactory);
        ReflectionTestUtils.setField(AsyncManager.class, "me", newAsyncManager());

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("User-Agent", "JUnit");
        request.setRemoteAddr("127.0.0.1");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
    }

    @AfterEach
    void tearDown()
    {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void login_shouldRejectWhenAttemptCountReachedLimit()
    {
        when(redisCache.getCacheObject("login_attempt:tester")).thenReturn(5);

        ServiceException exception = assertThrows(ServiceException.class,
            () -> sysLoginService.login("tester", "Password123", "code", "uuid"));

        assertEquals("登录尝试过于频繁，请5分钟后再试", exception.getMessage());
        verify(authenticationManager, never()).authenticate(any(Authentication.class));
    }

    @Test
    void login_shouldIncrementAttemptCounterWhenAuthenticationFails()
    {
        when(redisCache.getCacheObject("login_attempt:tester")).thenReturn(null);
        when(authenticationManager.authenticate(any(Authentication.class)))
            .thenThrow(new BadCredentialsException("bad credentials"));

        assertThrows(UserPasswordNotMatchException.class,
            () -> sysLoginService.login("tester", "Password123", "code", "uuid"));

        verify(redisCache).setCacheObject("login_attempt:tester", 1, 5, TimeUnit.MINUTES);
    }

    @Test
    void login_shouldClearAttemptCounterAndReturnTokenPairWhenAuthenticationSucceeds()
    {
        LoginUser loginUser = createLoginUser(200L, "tester");
        Authentication authentication =
            new UsernamePasswordAuthenticationToken(loginUser, null, Collections.emptyList());
        LoginTokenPair pair = new LoginTokenPair("access-token", "refresh-token");

        when(redisCache.getCacheObject("login_attempt:tester")).thenReturn(1);
        when(authenticationManager.authenticate(any(Authentication.class))).thenReturn(authentication);
        when(tokenService.createTokenPair(loginUser)).thenReturn(pair);

        LoginTokenPair result = sysLoginService.login("tester", "Password123", "code", "uuid");

        assertEquals("access-token", result.getToken());
        assertEquals("refresh-token", result.getRefreshToken());
        verify(redisCache).deleteObject("login_attempt:tester");
        verify(userService).updateLoginInfo(eq(200L), eq("127.0.0.1"), any(Date.class));
    }

    @Test
    void login_shouldSkipCaptchaValidationForAppClient()
    {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("User-Agent", "JUnit");
        request.addHeader("X-Ballshow-Client", "app-plus");
        request.setRemoteAddr("127.0.0.1");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));

        LoginUser loginUser = createLoginUser(200L, "tester");
        Authentication authentication =
            new UsernamePasswordAuthenticationToken(loginUser, null, Collections.emptyList());
        LoginTokenPair pair = new LoginTokenPair("access-token", "refresh-token");

        when(configService.selectCaptchaEnabled()).thenReturn(true);
        when(redisCache.getCacheObject("login_attempt:tester")).thenReturn(null);
        when(authenticationManager.authenticate(any(Authentication.class))).thenReturn(authentication);
        when(tokenService.createTokenPair(loginUser)).thenReturn(pair);

        LoginTokenPair result = sysLoginService.login("tester", "Password123", "", "");

        assertEquals("access-token", result.getToken());
        assertEquals("refresh-token", result.getRefreshToken());
        verify(userService).updateLoginInfo(eq(200L), eq("127.0.0.1"), any(Date.class));
    }

    private LoginUser createLoginUser(Long userId, String username)
    {
        SysUser user = new SysUser();
        user.setUserId(userId);
        user.setDeptId(1L);
        user.setUserName(username);
        user.setNickName(username);
        user.setPassword("Password123");
        return new LoginUser(userId, 1L, user, Collections.emptySet());
    }

    private AsyncManager newAsyncManager() throws Exception
    {
        Constructor<AsyncManager> constructor = AsyncManager.class.getDeclaredConstructor();
        constructor.setAccessible(true);
        return constructor.newInstance();
    }
}
