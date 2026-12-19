package hoop.ballshow.web.controller.ai;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.ai.domain.BballAiAvatar;
import hoop.ballshow.ai.service.IAiAvatarService;
import hoop.ballshow.system.service.ISysUserService;
import hoop.ballshow.common.core.page.TableDataInfo;

/**
 * AI头像生成Controller
 *
 * @author ballshow
 * @date 2026-03-10
 */
@RestController
@RequestMapping("/ai/avatar")
public class AiAvatarController extends BaseController
{
    @Autowired
    private IAiAvatarService aiAvatarService;

    @Autowired
    private ISysUserService sysUserService;

    /**
     * 生成头像
     *
     * @param image 用户上传的照片(MultipartFile)
     * @param style 风格(slam_dunk/kuroko/youth)
     */
    @PreAuthorize("@ss.hasPermi('ai:avatar:add')")
    @Log(title = "AI头像生成", businessType = BusinessType.INSERT)
    @PostMapping("/generate")
    public AjaxResult generate(@RequestParam("image") MultipartFile image,
                               @RequestParam("style") String style)
    {
        BballAiAvatar avatar = aiAvatarService.generateAvatar(image, style);
        AjaxResult ajax = AjaxResult.success("头像生成任务已提交");
        ajax.put("data", avatar);
        return ajax;
    }

    /**
     * 查询头像生成结果
     */
    @PreAuthorize("@ss.hasPermi('ai:avatar:query')")
    @GetMapping("/task/{avatarId}")
    public AjaxResult getTask(@PathVariable("avatarId") Long avatarId)
    {
        return success(aiAvatarService.selectAvatarByAvatarId(avatarId));
    }

    /**
     * 查询我的头像列表
     */
    @PreAuthorize("@ss.hasPermi('ai:avatar:list')")
    @GetMapping("/list")
    public TableDataInfo list()
    {
        startPage();
        List<BballAiAvatar> list = aiAvatarService.selectAvatarListByUserId(SecurityUtils.getUserId());
        return getDataTable(list);
    }

    /**
     * 设为头像(更新sys_user的avatar字段)
     * ISysUserService在ballshow-system模块，仅在Controller层(ballshow-admin)可用
     */
    @PreAuthorize("@ss.hasPermi('ai:avatar:edit')")
    @Log(title = "AI头像应用", businessType = BusinessType.UPDATE)
    @PostMapping("/apply/{avatarId}")
    public AjaxResult apply(@PathVariable("avatarId") Long avatarId)
    {
        String avatarPath = aiAvatarService.getFinishedAvatarPath(avatarId);
        boolean updated = sysUserService.updateUserAvatar(SecurityUtils.getUserId(), avatarPath);
        return toAjax(updated);
    }

    /**
     * 删除头像记录
     */
    @PreAuthorize("@ss.hasPermi('ai:avatar:remove')")
    @Log(title = "AI头像删除", businessType = BusinessType.DELETE)
    @DeleteMapping("/{avatarIds}")
    public AjaxResult remove(@PathVariable Long[] avatarIds)
    {
        return toAjax(aiAvatarService.deleteAvatarByAvatarIds(avatarIds));
    }

    /**
     * AI球衣生成（基于已完成的头像二次编辑）
     */
    @PreAuthorize("@ss.hasPermi('ai:avatar:add')")
    @Log(title = "AI球衣生成", businessType = BusinessType.INSERT)
    @PostMapping("/jersey")
    public AjaxResult jersey(@RequestParam("avatarId") Long avatarId,
                             @RequestParam("team") String team,
                             @RequestParam(value = "number", defaultValue = "23") Integer number,
                             @RequestParam(value = "name", defaultValue = "PLAYER") String name)
    {
        BballAiAvatar avatar = aiAvatarService.generateJersey(avatarId, team, number, name);
        AjaxResult ajax = AjaxResult.success("球衣生成任务已提交");
        ajax.put("data", avatar);
        return ajax;
    }
}
