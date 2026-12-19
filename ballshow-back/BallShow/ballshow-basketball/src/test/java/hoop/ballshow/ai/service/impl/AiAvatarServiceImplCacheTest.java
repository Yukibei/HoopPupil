package hoop.ballshow.ai.service.impl;

import hoop.ballshow.ai.cache.service.AiContentCacheService;
import hoop.ballshow.ai.cache.support.AiContentCacheHit;
import hoop.ballshow.ai.cache.support.AiContentCacheSaveRequest;
import hoop.ballshow.ai.client.AiAvatarClient;
import hoop.ballshow.ai.client.AvatarTaskResult;
import hoop.ballshow.ai.domain.BballAiAvatar;
import hoop.ballshow.ai.mapper.BballAiAvatarMapper;
import hoop.ballshow.ai.service.support.AiAvatarCacheSupport;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Collections;
import java.util.concurrent.Executor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AiAvatarServiceImplCacheTest
{
    @Mock
    private BballAiAvatarMapper bballAiAvatarMapper;

    @Mock
    private AiAvatarClient aiAvatarClient;

    @Mock
    private AiContentCacheService aiContentCacheService;

    @Mock
    private Executor aiTaskExecutor;

    @Spy
    private AiAvatarCacheSupport aiAvatarCacheSupport = new AiAvatarCacheSupport();

    @InjectMocks
    private AiAvatarServiceImpl service;

    @BeforeEach
    void setUpSecurityContext()
    {
        SysUser user = new SysUser();
        user.setUserId(66L);
        user.setUserName("cache-user");
        LoginUser loginUser = new LoginUser(66L, 1L, user, Collections.emptySet());
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(loginUser, null, Collections.emptyList())
        );
    }

    @AfterEach
    void clearSecurityContext()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void generateJersey_shouldReturnCachedAvatarWhenCacheHit()
    {
        BballAiAvatar sourceAvatar = buildAvatar(12L, 66L, "1", "/profile/avatar/source.png", "anime");
        BballAiAvatar cachedAvatar = buildAvatar(88L, 66L, "1", "/profile/avatar/jersey.png", "jersey_lakers");

        when(bballAiAvatarMapper.selectBballAiAvatarByAvatarId(eq(12L))).thenReturn(sourceAvatar);
        when(aiContentCacheService.findHit(any())).thenReturn(new AiContentCacheHit(3L, 88L, null));
        when(bballAiAvatarMapper.selectBballAiAvatarByAvatarId(eq(88L))).thenReturn(cachedAvatar);

        BballAiAvatar result = service.generateJersey(12L, "lakers", 23, "James");

        assertEquals(88L, result.getAvatarId());
        verifyNoInteractions(aiAvatarClient, aiTaskExecutor);
        verify(bballAiAvatarMapper).selectBballAiAvatarByAvatarId(12L);
        verify(bballAiAvatarMapper).selectBballAiAvatarByAvatarId(88L);
    }

    @Test
    void asyncGenerateJersey_shouldSaveCacheWithAvatarOwner()
    {
        SecurityContextHolder.clearContext();

        AvatarTaskResult taskResult = new AvatarTaskResult();
        taskResult.setExternalTaskId("jersey-task-1");
        taskResult.setStatus("done");
        taskResult.setResultImgUrl("/profile/avatar/jersey-finished.png");
        taskResult.setCostMs(1200);
        when(aiAvatarClient.submitJerseyTask("/profile/avatar/source.png", "lakers", 23, "James"))
            .thenReturn(taskResult);

        service.asyncGenerateJersey(99L, "/profile/avatar/source.png", "lakers", 23, "James", 66L, "cache-user", 12L);

        ArgumentCaptor<AiContentCacheSaveRequest> saveCaptor = ArgumentCaptor.forClass(AiContentCacheSaveRequest.class);
        verify(aiContentCacheService).save(saveCaptor.capture());

        AiContentCacheSaveRequest request = saveCaptor.getValue();
        assertEquals(66L, request.getUserId());
        assertEquals("cache-user", request.getOperator());
        assertEquals(99L, request.getSourceRecordId());
    }

    private BballAiAvatar buildAvatar(Long avatarId, Long userId, String status, String resultImg, String style)
    {
        BballAiAvatar avatar = new BballAiAvatar();
        avatar.setAvatarId(avatarId);
        avatar.setUserId(userId);
        avatar.setStatus(status);
        avatar.setResultImg(resultImg);
        avatar.setStyle(style);
        return avatar;
    }
}
