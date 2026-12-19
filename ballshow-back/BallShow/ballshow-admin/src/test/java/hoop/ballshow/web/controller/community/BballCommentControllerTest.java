package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.community.domain.BballComment;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.service.IBballCommentService;
import hoop.ballshow.community.service.IBballPostService;
import hoop.ballshow.web.controller.community.support.CommunityPostPushGateway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballCommentControllerTest
{
    @Mock
    private IBballCommentService bballCommentService;

    @Mock
    private IBballPostService bballPostService;

    @Mock
    private CommunityPostPushGateway communityPostPushGateway;

    @InjectMocks
    private BballCommentController controller;

    @Test
    void add_shouldPushPostCommentRealtimeEventWhenInsertSucceeds()
    {
        BballComment request = new BballComment();
        request.setPostId(10L);
        request.setContent("realtime comment");
        BballPost post = new BballPost();
        post.setPostId(10L);
        post.setCommentCount(5);
        post.setLikeCount(2);
        when(bballCommentService.insertBballComment(request)).thenReturn(1);
        when(bballPostService.selectBballPostByPostId(10L)).thenReturn(post);

        AjaxResult result = controller.add(request);

        assertEquals(200, result.get("code"));
        verify(communityPostPushGateway).pushPostCommentChanged(post);
    }

    @Test
    void remove_shouldPushPostCommentRealtimeEventWhenDeleteSucceeds()
    {
        BballComment comment = new BballComment();
        comment.setCommentId(20L);
        comment.setPostId(10L);
        BballPost post = new BballPost();
        post.setPostId(10L);
        post.setCommentCount(4);
        when(bballCommentService.selectBballCommentByCommentId(20L)).thenReturn(comment);
        when(bballCommentService.deleteBballCommentByCommentIds(any(Long[].class))).thenReturn(1);
        when(bballPostService.selectBballPostByPostId(10L)).thenReturn(post);

        AjaxResult result = controller.remove(new Long[]{20L});

        assertEquals(200, result.get("code"));
        verify(communityPostPushGateway).pushPostCommentChanged(post);
    }

    @Test
    void remove_shouldSkipRealtimePushWhenDeleteFails()
    {
        BballComment comment = new BballComment();
        comment.setCommentId(20L);
        comment.setPostId(10L);
        when(bballCommentService.selectBballCommentByCommentId(20L)).thenReturn(comment);
        when(bballCommentService.deleteBballCommentByCommentIds(any(Long[].class))).thenReturn(0);

        AjaxResult result = controller.remove(new Long[]{20L});

        assertEquals(500, result.get("code"));
        verify(communityPostPushGateway, never()).pushPostCommentChanged(any(BballPost.class));
        verify(bballPostService, never()).selectBballPostByPostId(anyLong());
    }
}
