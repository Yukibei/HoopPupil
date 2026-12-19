package hoop.ballshow.web.controller.community;

import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.community.domain.BballEmoji;
import hoop.ballshow.community.service.IBballEmojiService;

/**
 * 表情包 Controller
 *
 * @author yuki
 * @date 2026-03-14
 */
@RestController
@RequestMapping("/community/emoji")
public class BballEmojiController extends BaseController
{
    @Autowired
    private IBballEmojiService emojiService;

    /**
     * 获取表情包列表
     */
    @GetMapping("/list")
    public AjaxResult list(@RequestParam(required = false) String category)
    {
        List<BballEmoji> list = emojiService.selectEmojiList(category);
        return success(list);
    }

    /**
     * 按分类获取表情包
     */
    @GetMapping("/group")
    public AjaxResult group()
    {
        Map<String, List<BballEmoji>> map = emojiService.selectEmojiGroupByCategory();
        return success(map);
    }
}
