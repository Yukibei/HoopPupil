package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.community.service.IBballPostService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/community/post")
public class BballPostController extends BaseController
{
    @Autowired
    private IBballPostService bballPostService;

    /** 信息流列表（分页） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/list")
    public TableDataInfo list(BballPost bballPost)
    {
        startPage();
        List<BballPost> list = bballPostService.selectBballPostList(bballPost);
        return getDataTable(list);
    }

    /** 帖子详情 */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{postId}")
    public AjaxResult getInfo(@PathVariable("postId") Long postId)
    {
        return success(bballPostService.selectBballPostByPostId(postId));
    }

    /** 上传帖子附件 */
    @PreAuthorize("isAuthenticated()")
    @Log(title = "社区帖子附件", businessType = BusinessType.INSERT)
    @PostMapping("/attachment/upload")
    public AjaxResult uploadAttachment(@RequestParam("file") MultipartFile file)
    {
        return success(bballPostService.uploadAttachment(file));
    }

    /** 发布帖子 */
    @PreAuthorize("isAuthenticated()")
    @Log(title = "社区帖子", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballPost bballPost)
    {
        int result = bballPostService.insertBballPost(bballPost);
        if (result > 0 && "deep".equals(bballPost.getPostCategory()))
        {
            AjaxResult ajaxResult = new AjaxResult();
            ajaxResult.put("code", 201);
            ajaxResult.put("msg", "帖子已提交，待审核");
            ajaxResult.put("data", bballPost);
            return ajaxResult;
        }
        return toAjax(result);
    }

    /** 编辑帖子 */
    @PreAuthorize("@ss.hasPermi('community:post:edit')")
    @Log(title = "社区帖子", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballPost bballPost)
    {
        return toAjax(bballPostService.updateBballPost(bballPost));
    }

    /** 删除帖子 */
    @PreAuthorize("@ss.hasPermi('community:post:remove')")
    @Log(title = "社区帖子", businessType = BusinessType.DELETE)
    @DeleteMapping("/{postIds}")
    public AjaxResult remove(@PathVariable Long[] postIds)
    {
        return toAjax(bballPostService.deleteBballPostByPostIds(postIds));
    }
}
