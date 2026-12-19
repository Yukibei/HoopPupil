package hoop.ballshow.community.service.impl;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.TimeUnit;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.community.domain.BballChatMessage;
import hoop.ballshow.community.domain.BballFollow;
import hoop.ballshow.community.domain.vo.ChatUserOption;
import hoop.ballshow.community.mapper.BballChatMessageMapper;
import hoop.ballshow.community.mapper.BballChatSettingMapper;
import hoop.ballshow.community.mapper.BballFollowMapper;
import hoop.ballshow.framework.websocket.OnlineUserManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballChatMessageServiceImplTest
{
    @Mock
    private BballChatMessageMapper chatMessageMapper;

    @Mock
    private BballChatSettingMapper chatSettingMapper;

    @Mock
    private BballFollowMapper followMapper;

    @Mock
    private RedisCache redisCache;

    @Mock
    private OnlineUserManager onlineUserManager;

    @InjectMocks
    private BballChatMessageServiceImpl service;

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void sendMessage_shouldPersistImmediatelyAndEvictRecentContactCaches()
    {
        setLoginUser(100L, "sender", "发送者");
        BballChatMessage message = new BballChatMessage();
        message.setReceiverId(200L);
        message.setContent("hello");

        service.sendMessage(message);

        verify(chatMessageMapper).insertMessage(message);
        verify(redisCache).increment("chat:unread:200:100");
        verify(redisCache).increment("chat:unread:total:200");
        verify(redisCache).deleteObject("chat:recent:100");
        verify(redisCache).deleteObject("chat:recent:200");
        assertEquals(100L, message.getSenderId());
        assertEquals("发送者", message.getSenderName());
    }

    @Test
    void sendMessage_shouldKeepProvidedSenderProfileWithoutSecurityContext()
    {
        BballChatMessage message = new BballChatMessage();
        message.setSenderId(100L);
        message.setSenderName("发送者");
        message.setSenderAvatar("/avatar.png");
        message.setReceiverId(200L);
        message.setContent("hello");

        service.sendMessage(message);

        verify(chatMessageMapper).insertMessage(message);
        assertEquals(100L, message.getSenderId());
        assertEquals("发送者", message.getSenderName());
        assertEquals("/avatar.png", message.getSenderAvatar());
    }

    @Test
    void markAsRead_shouldDeleteUnreadCacheForSender()
    {
        when(chatMessageMapper.markAsRead(200L, 100L)).thenReturn(2);

        int rows = service.markAsRead(200L, 100L);

        assertEquals(2, rows);
        verify(redisCache).deleteObject("chat:unread:200:100");
        verify(redisCache).deleteObject("chat:recent:200");
    }

    @Test
    void selectUnreadCount_shouldUseCachedTotalBeforeFallingBackToDatabase()
    {
        when(redisCache.getCacheObject("chat:unread:total:200")).thenReturn(5);

        int count = service.selectUnreadCount(200L);

        assertEquals(5, count);
        verify(chatMessageMapper, never()).selectUnreadCount(200L);
    }

    @Test
    void selectUnreadCount_shouldFallbackToDatabaseWhenCacheMisses()
    {
        when(redisCache.getCacheObject("chat:unread:total:200")).thenReturn(null);
        when(chatMessageMapper.selectUnreadCount(200L)).thenReturn(4);

        int count = service.selectUnreadCount(200L);

        assertEquals(4, count);
        verify(chatMessageMapper).selectUnreadCount(200L);
    }

    @Test
    void selectRecentContacts_shouldReturnCachedContactsBeforeQueryingMapper()
    {
        List<BballChatMessage> cachedContacts = Collections.singletonList(new BballChatMessage());
        when(redisCache.getCacheObject("chat:recent:200")).thenReturn(cachedContacts);

        List<BballChatMessage> result = service.selectRecentContacts(200L);

        assertEquals(1, result.size());
        verify(chatMessageMapper, never()).selectRecentContacts(200L);
    }

    @Test
    void selectRecentContacts_shouldIgnoreEmptyCacheAndQueryMapper()
    {
        List<BballChatMessage> contacts = Collections.singletonList(new BballChatMessage());
        when(redisCache.getCacheObject("chat:recent:200")).thenReturn(Collections.emptyList());
        when(chatMessageMapper.selectRecentContacts(200L)).thenReturn(contacts);

        List<BballChatMessage> result = service.selectRecentContacts(200L);

        assertEquals(1, result.size());
        verify(redisCache).deleteObject("chat:recent:200");
        verify(chatMessageMapper).selectRecentContacts(200L);
        verify(redisCache).setCacheObject("chat:recent:200", contacts, 5, TimeUnit.MINUTES);
    }

    @Test
    void selectRecentContacts_shouldCacheMapperResultOnMiss()
    {
        List<BballChatMessage> contacts = Collections.singletonList(new BballChatMessage());
        when(redisCache.getCacheObject("chat:recent:200")).thenReturn(null);
        when(chatMessageMapper.selectRecentContacts(200L)).thenReturn(contacts);

        List<BballChatMessage> result = service.selectRecentContacts(200L);

        assertEquals(1, result.size());
        verify(redisCache).setCacheObject("chat:recent:200", contacts, 5, TimeUnit.MINUTES);
    }

    @Test
    void selectRecentContacts_shouldNotCacheEmptyMapperResult()
    {
        List<BballChatMessage> contacts = Collections.emptyList();
        when(redisCache.getCacheObject("chat:recent:200")).thenReturn(null);
        when(chatMessageMapper.selectRecentContacts(200L)).thenReturn(contacts);

        List<BballChatMessage> result = service.selectRecentContacts(200L);

        assertEquals(0, result.size());
        verify(redisCache, never()).setCacheObject("chat:recent:200", contacts, 5, TimeUnit.MINUTES);
    }

    @Test
    void selectChatUsers_shouldOnlyReturnMutualFollowUsers()
    {
        BballFollow mutualFollow = follow(100L, 200L, "互关用户", "/200.png");
        BballFollow oneWayFollow = follow(100L, 300L, "单向关注", "/300.png");
        BballFollow duplicatedMutualFollow = follow(100L, 200L, "互关用户", "/200.png");
        when(followMapper.selectFollowingList(100L))
                .thenReturn(Arrays.asList(mutualFollow, oneWayFollow, duplicatedMutualFollow));
        when(followMapper.selectFollowerList(100L))
                .thenReturn(Arrays.asList(follow(200L, 100L, null, null), follow(400L, 100L, null, null)));
        when(onlineUserManager.isOnline(200L)).thenReturn(true);

        List<ChatUserOption> result = service.selectChatUsers(100L);

        assertEquals(1, result.size());
        assertEquals(200L, result.get(0).getUserId());
        assertEquals("互关用户", result.get(0).getNickName());
        assertEquals("/200.png", result.get(0).getAvatar());
        assertEquals(1, result.get(0).getIsOnline());
    }

    private void setLoginUser(Long userId, String username, String nickName)
    {
        SysUser user = new SysUser();
        user.setUserId(userId);
        user.setUserName(username);
        user.setNickName(nickName);
        LoginUser loginUser = new LoginUser(userId, 1L, user, Collections.emptySet());
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(loginUser, null, loginUser.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private BballFollow follow(Long followerId, Long followeeId, String nickName, String avatar)
    {
        BballFollow follow = new BballFollow();
        follow.setFollowerId(followerId);
        follow.setFolloweeId(followeeId);
        follow.setFolloweeNickName(nickName);
        follow.setFolloweeAvatar(avatar);
        return follow;
    }
}
