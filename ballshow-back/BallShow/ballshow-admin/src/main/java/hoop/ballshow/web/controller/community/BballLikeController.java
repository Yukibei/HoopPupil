package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.community.domain.BballComment;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.service.IBballCommentService;
import hoop.ballshow.community.service.IBballLikeService;
import hoop.ballshow.community.service.IBballPostService;
import hoop.ballshow.web.controller.community.support.CommunityPostPushGateway;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/community/like")
public class BballLikeController extends BaseController
{
    @Autowired
    private IBballLikeService bballLikeService;

    @Autowired
    private IBballPostService bballPostService;

    @Autowired
    private IBballCommentService bballCommentService;

    @Autowired
    private CommunityPostPushGateway communityPostPushGateway;

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{targetType}/{targetId}")
    public AjaxResult toggle(@PathVariable("targetType") String targetType,
                             @PathVariable("targetId") Long targetId)
    {
        boolean liked = bballLikeService.toggleLike(targetType, targetId);
        pushCommunityRealtimeEvent(targetType, targetId);
        AjaxResult ajax = AjaxResult.success(liked ? "点赞成功" : "已取消点赞");
        ajax.put("liked", liked);
        return ajax;
    }

    private void pushCommunityRealtimeEvent(String targetType, Long targetId)
    {
        if ("post".equals(targetType))
        {
            BballPost post = bballPostService.selectBballPostByPostId(targetId);
            communityPostPushGateway.pushPostLikeChanged(post);
            return;
        }
        if ("comment".equals(targetType))
        {
            BballComment comment = bballCommentService.selectBballCommentByCommentId(targetId);
            communityPostPushGateway.pushCommentLikeChanged(comment);
        }
    }
}
