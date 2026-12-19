package hoop.ballshow.ai.service.support;

import hoop.ballshow.ai.cache.support.AiContentCacheLookup;
import hoop.ballshow.ai.cache.support.AiContentCacheSaveRequest;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.stereotype.Component;

import java.util.Date;

@Component
public class AiAvatarCacheSupport
{
    private static final String CONTENT_TYPE = "ai_avatar";

    public AiContentCacheLookup buildAvatarLookup(Long userId, String style, String fileHash)
    {
        AiContentCacheLookup lookup = new AiContentCacheLookup();
        lookup.setUserId(userId);
        lookup.setContentType(CONTENT_TYPE);
        lookup.setBizKey(buildAvatarBizKey(style, fileHash));
        lookup.setMatchGroup(style);
        lookup.setPromptText("生成头像 style=" + style);
        lookup.setSimilarityEnabled(false);
        return lookup;
    }

    public AiContentCacheLookup buildJerseyLookup(Long userId, Long sourceAvatarId,
                                                  String team, Integer number, String name)
    {
        AiContentCacheLookup lookup = new AiContentCacheLookup();
        lookup.setUserId(userId);
        lookup.setContentType(CONTENT_TYPE);
        lookup.setBizKey(buildJerseyBizKey(sourceAvatarId, team, number, name));
        lookup.setMatchGroup("jersey_" + team);
        lookup.setPromptText(buildJerseyPromptText(sourceAvatarId, team, number, name));
        lookup.setSimilarityEnabled(false);
        return lookup;
    }

    public AiContentCacheSaveRequest buildAvatarSaveRequest(Long avatarId, Long userId, String operator,
                                                            String style, String fileHash, String resultImg)
    {
        AiContentCacheSaveRequest request = new AiContentCacheSaveRequest();
        request.setUserId(userId);
        request.setContentType(CONTENT_TYPE);
        request.setBizKey(buildAvatarBizKey(style, fileHash));
        request.setMatchGroup(style);
        request.setPromptText("生成头像 style=" + style);
        request.setSourceRecordId(avatarId);
        request.setContentData(resultImg);
        request.setExpireTime(DateUtils.addDays(new Date(), 7));
        request.setOperator(operator);
        return request;
    }

    public AiContentCacheSaveRequest buildJerseySaveRequest(Long avatarId, Long userId, String operator,
                                                            Long sourceAvatarId, String team,
                                                            Integer number, String name, String resultImg)
    {
        AiContentCacheSaveRequest request = new AiContentCacheSaveRequest();
        request.setUserId(userId);
        request.setContentType(CONTENT_TYPE);
        request.setBizKey(buildJerseyBizKey(sourceAvatarId, team, number, name));
        request.setMatchGroup("jersey_" + team);
        request.setPromptText(buildJerseyPromptText(sourceAvatarId, team, number, name));
        request.setSourceRecordId(avatarId);
        request.setContentData(resultImg);
        request.setExpireTime(DateUtils.addDays(new Date(), 7));
        request.setOperator(operator);
        return request;
    }

    private String buildAvatarBizKey(String style, String fileHash)
    {
        return "style:" + style + ":image:" + fileHash;
    }

    private String buildJerseyBizKey(Long sourceAvatarId, String team, Integer number, String name)
    {
        return "sourceAvatar:" + sourceAvatarId + ":team:" + team + ":number:" + number + ":name:" + normalizeName(name);
    }

    private String buildJerseyPromptText(Long sourceAvatarId, String team, Integer number, String name)
    {
        return "生成球衣 sourceAvatarId=" + sourceAvatarId
            + " team=" + team + " number=" + number + " name=" + normalizeName(name);
    }

    private String normalizeName(String name)
    {
        return name == null ? "" : name.trim();
    }
}
