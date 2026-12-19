package hoop.ballshow.web.controller.community;

import java.util.List;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.LimitType;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.domain.BballChatMessage;
import hoop.ballshow.community.domain.BballChatSetting;
import hoop.ballshow.community.service.IBballChatMessageService;
import hoop.ballshow.web.controller.community.support.ChatPushGateway;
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

@RestController
@RequestMapping("/community/chat")
public class BballChatController extends BaseController
{
    @Autowired
    private IBballChatMessageService chatMessageService;

    @Autowired
    private ChatPushGateway chatPushGateway;

    @PreAuthorize("isAuthenticated()")
    @RateLimiter(count = 60, time = 60, limitType = LimitType.USER)
    @PostMapping("/send")
    public AjaxResult send(@RequestBody BballChatMessage msg)
    {
        if (msg.getReceiverId() == null)
        {
            return error("接收者不能为空");
        }

        Long senderId = SecurityUtils.getUserId();
        if (msg.getReceiverId().equals(senderId))
        {
            return error("不能给自己发私信");
        }

        LoginUser loginUser = SecurityUtils.getLoginUser();
        SysUser user = loginUser.getUser();
        msg.setSenderId(senderId);
        msg.setSenderName(user.getNickName());
        msg.setSenderAvatar(user.getAvatar());
        BballChatMessage saved = chatMessageService.sendMessage(msg);
        chatPushGateway.pushChatMessage(saved, senderId);
        return success(saved);
    }

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/history/{targetId}")
    public TableDataInfo history(@PathVariable("targetId") Long targetId)
    {
        startPage();
        List<BballChatMessage> list = chatMessageService.selectChatHistory(SecurityUtils.getUserId(), targetId);
        return getDataTable(list);
    }

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/contacts")
    public AjaxResult contacts()
    {
        return success(chatMessageService.selectRecentContacts(SecurityUtils.getUserId()));
    }

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/users")
    public AjaxResult users()
    {
        return success(chatMessageService.selectChatUsers(SecurityUtils.getUserId()));
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/read/{senderId}")
    public AjaxResult markAsRead(@PathVariable("senderId") Long senderId)
    {
        chatMessageService.markAsRead(SecurityUtils.getUserId(), senderId);
        return success();
    }

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/unread-count")
    public AjaxResult unreadCount()
    {
        return success(chatMessageService.selectUnreadCount(SecurityUtils.getUserId()));
    }

    @PreAuthorize("isAuthenticated()")
    @DeleteMapping("/clear/{targetId}")
    public AjaxResult clear(@PathVariable("targetId") Long targetId)
    {
        chatMessageService.deleteChatHistory(SecurityUtils.getUserId(), targetId);
        return success();
    }

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/setting/{targetId}")
    public AjaxResult getSetting(@PathVariable("targetId") Long targetId)
    {
        BballChatSetting setting = chatMessageService.getChatSetting(SecurityUtils.getUserId(), targetId);
        if (setting == null)
        {
            setting = new BballChatSetting();
            setting.setIsMuted(0);
            setting.setIsPinned(0);
        }
        return success(setting);
    }

    @PreAuthorize("isAuthenticated()")
    @PutMapping("/mute/{targetId}")
    public AjaxResult updateMute(@PathVariable("targetId") Long targetId, @RequestParam("muted") boolean muted)
    {
        chatMessageService.updateMute(SecurityUtils.getUserId(), targetId, muted);
        return success();
    }

    @PreAuthorize("isAuthenticated()")
    @PutMapping("/pin/{targetId}")
    public AjaxResult updatePin(@PathVariable("targetId") Long targetId, @RequestParam("pinned") boolean pinned)
    {
        chatMessageService.updatePin(SecurityUtils.getUserId(), targetId, pinned);
        return success();
    }
}
