package hoop.ballshow.framework.web.service;

import java.lang.reflect.Field;
import java.util.Arrays;
import java.util.Collections;
import java.util.concurrent.TimeUnit;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.framework.web.service.dto.LoginSessionRecord;
import hoop.ballshow.framework.web.service.dto.LoginTokenPair;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TokenServiceTest
{
    @Mock
    private RedisCache redisCache;

    @InjectMocks
    private TokenService tokenService;

    @BeforeEach
    void setUp()
    {
        ReflectionTestUtils.setField(tokenService, "secret", "unit-test-secret");
        ReflectionTestUtils.setField(tokenService, "expireTime", 30);
        ReflectionTestUtils.setField(tokenService, "refreshExpireDays", 7);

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
    void createTokenPair_shouldReturnAccessTokenAndRefreshToken()
    {
        LoginUser loginUser = createLoginUser(101L, "tester");

        LoginTokenPair pair = tokenService.createTokenPair(loginUser);

        assertNotNull(pair.getToken());
        assertNotNull(pair.getRefreshToken());
        assertNotEquals(pair.getToken(), pair.getRefreshToken());
        verify(redisCache).setCacheObject(eq("login_tokens:" + loginUser.getToken()), eq(loginUser), eq(30), eq(TimeUnit.MINUTES));

        ArgumentCaptor<String> refreshKeyCaptor = ArgumentCaptor.forClass(String.class);
        verify(redisCache).setCacheObject(refreshKeyCaptor.capture(), eq(101L), eq(7), eq(TimeUnit.DAYS));
        assertEquals("login_refresh_tokens:" + pair.getRefreshToken(), refreshKeyCaptor.getValue());

        ArgumentCaptor<LoginSessionRecord> sessionCaptor = ArgumentCaptor.forClass(LoginSessionRecord.class);
        verify(redisCache).setCacheObject(eq("login_active_users:101"), sessionCaptor.capture(), eq(7), eq(TimeUnit.DAYS));
        assertEquals(101L, sessionCaptor.getValue().getUserId());
        assertEquals(loginUser.getToken(), sessionCaptor.getValue().getAccessToken());
        assertEquals(pair.getRefreshToken(), sessionCaptor.getValue().getRefreshToken());
    }

    @Test
    void createTokenPair_shouldRevokePreviousSessionForSameUser()
    {
        LoginUser loginUser = createLoginUser(101L, "tester");
        LoginSessionRecord previousSession = new LoginSessionRecord(101L, "old-access", "old-refresh");
        when(redisCache.getCacheObject("login_active_users:101")).thenReturn(previousSession);

        tokenService.createTokenPair(loginUser);

        verify(redisCache).deleteObject("login_tokens:old-access");
        verify(redisCache).deleteObject("login_refresh_tokens:old-refresh");
        verify(redisCache).deleteObject("login_tokens:refresh:old-refresh");
    }

    @Test
    void createTokenPair_shouldRevokeLegacyAccessTokensWhenActiveSessionMissing()
    {
        LoginUser loginUser = createLoginUser(101L, "tester");
        LoginUser staleLoginUser = createLoginUser(101L, "tester");
        staleLoginUser.setToken("stale-access");
        LoginUser otherLoginUser = createLoginUser(202L, "other");
        otherLoginUser.setToken("other-access");

        when(redisCache.getCacheObject("login_active_users:101")).thenReturn(null);
        when(redisCache.keys("login_tokens:*")).thenReturn(Arrays.asList(
            "login_tokens:stale-access",
            "login_tokens:other-access",
            "login_tokens:refresh:legacy-refresh"
        ));
        when(redisCache.getCacheObject("login_tokens:stale-access")).thenReturn(staleLoginUser);
        when(redisCache.getCacheObject("login_tokens:other-access")).thenReturn(otherLoginUser);
        when(redisCache.getCacheObject("login_tokens:refresh:legacy-refresh")).thenReturn(101L);

        tokenService.createTokenPair(loginUser);

        verify(redisCache).deleteObject("login_tokens:stale-access");
    }

    @Test
    void delLoginUser_shouldRevokeRefreshTokenWhenAccessTokenIsActive()
    {
        LoginUser loginUser = createLoginUser(101L, "tester");
        loginUser.setToken("active-access");
        LoginSessionRecord currentSession = new LoginSessionRecord(101L, "active-access", "refresh-token");

        when(redisCache.getCacheObject("login_tokens:active-access")).thenReturn(loginUser);
        when(redisCache.getCacheObject("login_active_users:101")).thenReturn(currentSession);

        tokenService.delLoginUser("active-access");

        verify(redisCache).deleteObject("login_tokens:active-access");
        verify(redisCache).deleteObject("login_refresh_tokens:refresh-token");
        verify(redisCache).deleteObject("login_tokens:refresh:refresh-token");
        verify(redisCache).deleteObject("login_active_users:101");
    }

    @Test
    void getUserIdByRefreshToken_shouldReadLegacyRefreshTokenDuringMigration()
    {
        when(redisCache.getCacheObject("login_refresh_tokens:legacy-refresh")).thenReturn(null);
        when(redisCache.getCacheObject("login_tokens:refresh:legacy-refresh")).thenReturn(101L);

        Long userId = tokenService.getUserIdByRefreshToken("legacy-refresh");

        assertEquals(101L, userId);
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
}
