package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.community.domain.BballComment;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.service.IBballCommentService;
import hoop.ballshow.community.service.IBballPostService;
import hoop.ballshow.web.controller.community.support.CommunityPostPushGateway;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/community/comment")
public class BballCommentController extends BaseController
{
    @Autowired
    private IBballCommentService bballCommentService;

    @Autowired
    private IBballPostService bballPostService;

    @Autowired
    private CommunityPostPushGateway communityPostPushGateway;

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/list")
    public TableDataInfo list(BballComment bballComment)
    {
        startPage();
        List<BballComment> list = bballCommentService.selectBballCommentList(bballComment);
        return getDataTable(list);
    }

    @PreAuthorize("isAuthenticated()")
    @Log(title = "社区评论", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballComment bballComment)
    {
        if (bballComment == null || bballComment.getPostId() == null)
        {
            return AjaxResult.error("postId不能为空");
        }
        if (bballComment.getContent() == null || bballComment.getContent().trim().isEmpty())
        {
            return AjaxResult.error("评论内容不能为空");
        }
        if (bballComment.getContent().trim().length() > 500)
        {
            return AjaxResult.error("评论内容不能超过500字");
        }
        int rows = bballCommentService.insertBballComment(bballComment);
        if (rows > 0)
        {
            pushPostCommentChanged(bballComment.getPostId());
        }
        return toAjax(rows);
    }

    @PreAuthorize("@ss.hasPermi('community:comment:remove')")
    @Log(title = "社区评论", businessType = BusinessType.DELETE)
    @DeleteMapping("/{commentIds}")
    public AjaxResult remove(@PathVariable Long[] commentIds)
    {
        Set<Long> affectedPostIds = collectAffectedPostIds(commentIds);
        int rows = bballCommentService.deleteBballCommentByCommentIds(commentIds);
        if (rows > 0)
        {
            for (Long postId : affectedPostIds)
            {
                pushPostCommentChanged(postId);
            }
        }
        return toAjax(rows);
    }

    private Set<Long> collectAffectedPostIds(Long[] commentIds)
    {
        Set<Long> affectedPostIds = new LinkedHashSet<>();
        if (commentIds == null)
        {
            return affectedPostIds;
        }
        for (Long commentId : commentIds)
        {
            BballComment comment = bballCommentService.selectBballCommentByCommentId(commentId);
            if (comment != null && comment.getPostId() != null)
            {
                affectedPostIds.add(comment.getPostId());
            }
        }
        return affectedPostIds;
    }

    private void pushPostCommentChanged(Long postId)
    {
        if (postId == null)
        {
            return;
        }
        BballPost post = bballPostService.selectBballPostByPostId(postId);
        communityPostPushGateway.pushPostCommentChanged(post);
    }
}
