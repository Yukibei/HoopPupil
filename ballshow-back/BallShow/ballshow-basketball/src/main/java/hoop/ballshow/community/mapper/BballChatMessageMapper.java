package hoop.ballshow.community.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.community.domain.BballChatMessage;

public interface BballChatMessageMapper
{
    public int insertMessage(BballChatMessage msg);

    public List<BballChatMessage> selectChatHistory(@Param("userId") Long userId, @Param("targetId") Long targetId);

    public List<BballChatMessage> selectRecentContacts(@Param("userId") Long userId);

    public int markAsRead(@Param("userId") Long userId, @Param("senderId") Long senderId);

    public int selectUnreadCount(@Param("userId") Long userId);

    public int deleteChatHistory(@Param("userId") Long userId, @Param("targetId") Long targetId);
}
