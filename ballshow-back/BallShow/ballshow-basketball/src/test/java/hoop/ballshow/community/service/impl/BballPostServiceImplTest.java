package hoop.ballshow.community.service.impl;

import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.community.domain.BballFileRecord;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.mapper.BballPostMapper;
import hoop.ballshow.community.service.IBballFileRecordService;
import hoop.ballshow.community.service.PostAttachmentUploadService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Arrays;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballPostServiceImplTest
{
    @Mock
    private BballPostMapper bballPostMapper;

    @Mock
    private IBballFileRecordService bballFileRecordService;

    @Mock
    private PostAttachmentUploadService postAttachmentUploadService;

    @InjectMocks
    private BballPostServiceImpl service;

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void insertBballPost_shouldBindUploadedFilesToCreatedPost()
    {
        mockLoginUser(88L, "tester");
        BballPost post = new BballPost();
        post.setContent("with attachments");
        post.setPostCategory("realtime");
        post.setMediaUrls("[\"https://cdn/a.webp\",\"https://cdn/b.webp\"]");
        when(bballPostMapper.insertBballPost(any(BballPost.class))).thenAnswer(invocation ->
        {
            BballPost argument = invocation.getArgument(0);
            argument.setPostId(100L);
            return 1;
        });

        int rows = service.insertBballPost(post);

        assertEquals(1, rows);
        assertEquals(Integer.valueOf(0), post.getAuditStatus());
        verify(bballFileRecordService).bindFilesToBizByUrls(
            88L,
            "post",
            "100",
            Arrays.asList("https://cdn/a.webp", "https://cdn/b.webp")
        );
    }

    @Test
    void updateBballPost_shouldRefreshAttachmentBindingByMediaUrls()
    {
        mockLoginUser(88L, "tester");
        BballPost post = new BballPost();
        post.setPostId(100L);
        post.setMediaUrls("[\"https://cdn/b.webp\"]");
        when(bballPostMapper.updateBballPost(post)).thenReturn(1);

        int rows = service.updateBballPost(post);

        assertEquals(1, rows);
        verify(bballFileRecordService).clearBizBindingByExcludedUrls(
            "post",
            "100",
            Collections.singletonList("https://cdn/b.webp")
        );
        verify(bballFileRecordService).bindFilesToBizByUrls(
            88L,
            "post",
            "100",
            Collections.singletonList("https://cdn/b.webp")
        );
    }

    @Test
    void selectBballPostByPostId_shouldPopulateAttachmentsAndThumbnail()
    {
        BballPost post = new BballPost();
        post.setPostId(100L);
        when(bballPostMapper.selectBballPostByPostId(100L)).thenReturn(post);
        BballFileRecord first = new BballFileRecord();
        first.setUrl("https://cdn/a.webp");
        first.setThumbnailUrl("https://cdn/thumb-a.webp");
        BballFileRecord second = new BballFileRecord();
        second.setUrl("https://cdn/b.webp");
        when(bballFileRecordService.selectBballFileRecordListByBiz("post", "100"))
            .thenReturn(Arrays.asList(first, second));

        BballPost result = service.selectBballPostByPostId(100L);

        assertNotNull(result);
        assertEquals(2, result.getAttachments().size());
        assertEquals("https://cdn/thumb-a.webp", result.getThumbnailUrl());
    }

    private void mockLoginUser(Long userId, String username)
    {
        SysUser user = new SysUser();
        user.setUserId(userId);
        user.setUserName(username);
        user.setPassword("pwd");
        LoginUser loginUser = new LoginUser(userId, 1L, user, Collections.emptySet());
        UsernamePasswordAuthenticationToken authentication =
            new UsernamePasswordAuthenticationToken(loginUser, null, Collections.emptyList());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
