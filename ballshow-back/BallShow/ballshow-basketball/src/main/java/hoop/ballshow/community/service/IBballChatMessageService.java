package hoop.ballshow.community.service;

import java.util.List;
import hoop.ballshow.community.domain.BballChatMessage;
import hoop.ballshow.community.domain.BballChatSetting;
import hoop.ballshow.community.domain.vo.ChatUserOption;

public interface IBballChatMessageService
{
    public BballChatMessage sendMessage(BballChatMessage msg);

    public List<BballChatMessage> selectChatHistory(Long userId, Long targetId);

    public List<BballChatMessage> selectRecentContacts(Long userId);

    public List<ChatUserOption> selectChatUsers(Long userId);

    public int markAsRead(Long userId, Long senderId);

    public int selectUnreadCount(Long userId);

    public int deleteChatHistory(Long userId, Long targetId);

    public BballChatSetting getChatSetting(Long userId, Long targetId);

    public void updateMute(Long userId, Long targetId, boolean muted);

    public void updatePin(Long userId, Long targetId, boolean pinned);
}
