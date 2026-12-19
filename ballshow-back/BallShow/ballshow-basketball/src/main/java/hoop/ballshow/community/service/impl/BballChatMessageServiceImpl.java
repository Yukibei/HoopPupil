package hoop.ballshow.community.service.impl;

import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.framework.websocket.OnlineUserManager;
import hoop.ballshow.community.domain.BballChatMessage;
import hoop.ballshow.community.domain.BballChatSetting;
import hoop.ballshow.community.domain.BballFollow;
import hoop.ballshow.community.domain.vo.ChatUserOption;
import hoop.ballshow.community.mapper.BballChatMessageMapper;
import hoop.ballshow.community.mapper.BballChatSettingMapper;
import hoop.ballshow.community.mapper.BballFollowMapper;
import hoop.ballshow.community.service.IBballChatMessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class BballChatMessageServiceImpl implements IBballChatMessageService
{
    private static final String UNREAD_KEY_PREFIX = "chat:unread:";

    private static final String UNREAD_TOTAL_KEY_PREFIX = "chat:unread:total:";

    private static final String RECENT_CONTACT_KEY_PREFIX = "chat:recent:";

    private static final int RECENT_CONTACT_TTL_MINUTES = 5;

    @Autowired
    private BballChatMessageMapper chatMessageMapper;

    @Autowired
    private BballChatSettingMapper chatSettingMapper;

    @Autowired
    private BballFollowMapper followMapper;

    @Autowired
    private RedisCache redisCache;

    @Autowired
    private OnlineUserManager onlineUserManager;

    @Override
    public BballChatMessage sendMessage(BballChatMessage msg)
    {
        populateSenderProfile(msg);
        if (msg.getMsgType() == null)
        {
            msg.setMsgType(1);
        }
        msg.setIsRead(0);
        msg.setSendTime(DateUtils.getNowDate());
        chatMessageMapper.insertMessage(msg);
        incrementUnread(msg.getReceiverId(), msg.getSenderId());
        evictRecentContactCache(msg.getSenderId());
        evictRecentContactCache(msg.getReceiverId());
        return msg;
    }

    @Override
    public List<BballChatMessage> selectChatHistory(Long userId, Long targetId)
    {
        return chatMessageMapper.selectChatHistory(userId, targetId);
    }

    @Override
    public List<BballChatMessage> selectRecentContacts(Long userId)
    {
        List<BballChatMessage> cachedContacts = redisCache.getCacheObject(buildRecentContactKey(userId));
        if (cachedContacts != null)
        {
            if (!cachedContacts.isEmpty())
            {
                return enrichRecentContactsOnlineStatus(cachedContacts);
            }
            evictRecentContactCache(userId);
        }

        List<BballChatMessage> contacts = chatMessageMapper.selectRecentContacts(userId);
        if (contacts != null && !contacts.isEmpty())
        {
            redisCache.setCacheObject(buildRecentContactKey(userId), contacts, RECENT_CONTACT_TTL_MINUTES, TimeUnit.MINUTES);
            enrichRecentContactsOnlineStatus(contacts);
        }
        return contacts == null ? Collections.emptyList() : contacts;
    }

    @Override
    public List<ChatUserOption> selectChatUsers(Long userId)
    {
        List<BballFollow> followingList = followMapper.selectFollowingList(userId);
        if (followingList == null || followingList.isEmpty())
        {
            return Collections.emptyList();
        }

        List<BballFollow> followerList = followMapper.selectFollowerList(userId);
        if (followerList == null || followerList.isEmpty())
        {
            return Collections.emptyList();
        }

        Set<Long> followerIds = followerList.stream()
                .map(BballFollow::getFollowerId)
                .filter(Objects::nonNull)
                .collect(Collectors.toCollection(LinkedHashSet::new));
        if (followerIds.isEmpty())
        {
            return Collections.emptyList();
        }

        Set<Long> appendedUserIds = new LinkedHashSet<>();
        return followingList.stream()
                .filter(follow -> follow.getFolloweeId() != null)
                .filter(follow -> followerIds.contains(follow.getFolloweeId()))
                .filter(follow -> appendedUserIds.add(follow.getFolloweeId()))
                .limit(50)
                .map(this::toChatUserOption)
                .collect(Collectors.toList());
    }

    @Override
    public int markAsRead(Long userId, Long senderId)
    {
        int rows = chatMessageMapper.markAsRead(userId, senderId);
        if (rows > 0)
        {
            Number perSender = redisCache.getCacheObject(buildUnreadKey(userId, senderId));
            redisCache.deleteObject(buildUnreadKey(userId, senderId));
            if (perSender != null && perSender.intValue() > 0)
            {
                String totalKey = UNREAD_TOTAL_KEY_PREFIX + userId;
                long newTotal = redisCache.decrement(totalKey);
                for (int i = 1; i < perSender.intValue(); i++)
                {
                    newTotal = redisCache.decrement(totalKey);
                }
                if (newTotal < 0)
                {
                    redisCache.setCacheObject(totalKey, 0);
                }
            }
            evictRecentContactCache(userId);
        }
        return rows;
    }

    @Override
    public int selectUnreadCount(Long userId)
    {
        Number total = redisCache.getCacheObject(UNREAD_TOTAL_KEY_PREFIX + userId);
        if (total != null)
        {
            return Math.max(0, total.intValue());
        }
        return chatMessageMapper.selectUnreadCount(userId);
    }

    @Override
    public int deleteChatHistory(Long userId, Long targetId)
    {
        int rows = chatMessageMapper.deleteChatHistory(userId, targetId);
        evictRecentContactCache(userId);
        evictRecentContactCache(targetId);
        return rows;
    }

    @Override
    public BballChatSetting getChatSetting(Long userId, Long targetId)
    {
        return chatSettingMapper.selectSetting(userId, targetId);
    }

    @Override
    public void updateMute(Long userId, Long targetId, boolean muted)
    {
        ensureSettingExists(userId, targetId);
        chatSettingMapper.updateMuted(userId, targetId, muted ? 1 : 0);
    }

    @Override
    public void updatePin(Long userId, Long targetId, boolean pinned)
    {
        ensureSettingExists(userId, targetId);
        chatSettingMapper.updatePinned(userId, targetId, pinned ? 1 : 0, pinned ? DateUtils.getNowDate() : null);
    }

    private void ensureSettingExists(Long userId, Long targetId)
    {
        BballChatSetting existing = chatSettingMapper.selectSetting(userId, targetId);
        if (existing == null)
        {
            BballChatSetting setting = new BballChatSetting();
            setting.setUserId(userId);
            setting.setTargetId(targetId);
            setting.setIsMuted(0);
            setting.setIsPinned(0);
            chatSettingMapper.insertSetting(setting);
        }
    }

    private void incrementUnread(Long receiverId, Long senderId)
    {
        if (receiverId != null && senderId != null)
        {
            redisCache.increment(buildUnreadKey(receiverId, senderId));
            redisCache.increment(UNREAD_TOTAL_KEY_PREFIX + receiverId);
        }
    }

    private ChatUserOption toChatUserOption(BballFollow follow)
    {
        ChatUserOption option = new ChatUserOption();
        option.setUserId(follow.getFolloweeId());
        option.setNickName(follow.getFolloweeNickName());
        option.setAvatar(follow.getFolloweeAvatar());
        option.setIsOnline(resolveOnlineFlag(follow.getFolloweeId()));
        return option;
    }

    private List<BballChatMessage> enrichRecentContactsOnlineStatus(List<BballChatMessage> contacts)
    {
        contacts.forEach(contact -> contact.setIsOnline(resolveOnlineFlag(contact.getContactId())));
        return contacts;
    }

    private Integer resolveOnlineFlag(Long userId)
    {
        return userId != null && onlineUserManager.isOnline(userId) ? 1 : 0;
    }

    private void populateSenderProfile(BballChatMessage msg)
    {
        if (msg.getSenderId() != null && msg.getSenderName() != null)
        {
            return;
        }

        LoginUser loginUser = SecurityUtils.getLoginUser();
        SysUser sysUser = loginUser.getUser();
        if (msg.getSenderId() == null)
        {
            msg.setSenderId(loginUser.getUserId());
        }
        if (msg.getSenderName() == null)
        {
            msg.setSenderName(sysUser.getNickName());
        }
        if (msg.getSenderAvatar() == null)
        {
            msg.setSenderAvatar(sysUser.getAvatar());
        }
    }

    private String buildUnreadKey(Long receiverId, Long senderId)
    {
        return UNREAD_KEY_PREFIX + receiverId + ":" + senderId;
    }

    private void evictRecentContactCache(Long userId)
    {
        if (userId != null)
        {
            redisCache.deleteObject(buildRecentContactKey(userId));
        }
    }

    private String buildRecentContactKey(Long userId)
    {
        return RECENT_CONTACT_KEY_PREFIX + userId;
    }
}
