package hoop.ballshow.web.controller.community.support;

import hoop.ballshow.community.domain.BballComment;
import hoop.ballshow.community.domain.BballPost;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
public class CommunityPostPushGateway
{
    private static final String COMMUNITY_POST_TOPIC = "/topic/community/post";

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    public void pushPostLikeChanged(BballPost post)
    {
        if (post == null || post.getPostId() == null)
        {
            return;
        }
        messagingTemplate.convertAndSend(COMMUNITY_POST_TOPIC, buildPostEvent("post_like_changed", post));
    }

    public void pushPostCommentChanged(BballPost post)
    {
        if (post == null || post.getPostId() == null)
        {
            return;
        }
        messagingTemplate.convertAndSend(COMMUNITY_POST_TOPIC, buildPostEvent("post_comment_changed", post));
    }

    public void pushCommentLikeChanged(BballComment comment)
    {
        if (comment == null || comment.getCommentId() == null || comment.getPostId() == null)
        {
            return;
        }
        CommunityPostRealtimeEvent event = new CommunityPostRealtimeEvent();
        event.setType("comment_like_changed");
        event.setPostId(comment.getPostId());
        event.setCommentId(comment.getCommentId());
        event.setLikeCount(comment.getLikeCount());
        messagingTemplate.convertAndSend(COMMUNITY_POST_TOPIC, event);
    }

    private CommunityPostRealtimeEvent buildPostEvent(String type, BballPost post)
    {
        CommunityPostRealtimeEvent event = new CommunityPostRealtimeEvent();
        event.setType(type);
        event.setPostId(post.getPostId());
        event.setLikeCount(post.getLikeCount());
        event.setCommentCount(post.getCommentCount());
        return event;
    }
}
