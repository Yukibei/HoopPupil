package hoop.ballshow.ai.service.support;

import hoop.ballshow.ai.cache.support.AiContentCacheLookup;
import hoop.ballshow.ai.cache.support.AiContentCacheSaveRequest;
import hoop.ballshow.ai.domain.BballAiVideo;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.stereotype.Component;
import org.springframework.util.DigestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import java.util.StringJoiner;

@Component
public class AiVideoCacheSupport
{
    public AiContentCacheLookup buildLookup(BballAiVideo video, String prompt, List<String> inputUrls)
    {
        AiContentCacheLookup lookup = new AiContentCacheLookup();
        lookup.setUserId(video.getUserId());
        lookup.setContentType("ai_video");
        lookup.setBizKey(buildBizKey(video, prompt, inputUrls));
        lookup.setMatchGroup(buildMatchGroup(video));
        lookup.setPromptText(prompt);
        lookup.setSimilarityEnabled("text".equals(video.getInputType()) && prompt != null && !prompt.trim().isEmpty());
        return lookup;
    }

    public AiContentCacheSaveRequest buildSaveRequest(Long videoId, BballAiVideo video,
                                                      String prompt, List<String> inputUrls, String operator)
    {
        AiContentCacheSaveRequest request = new AiContentCacheSaveRequest();
        request.setUserId(video.getUserId());
        request.setContentType("ai_video");
        request.setBizKey(buildBizKey(video, prompt, inputUrls));
        request.setMatchGroup(buildMatchGroup(video));
        request.setPromptText(prompt);
        request.setSourceRecordId(videoId);
        request.setContentData(video.getVideoUrl());
        request.setExpireTime(DateUtils.addDays(new Date(), 7));
        request.setOperator(operator);
        return request;
    }

    private String buildBizKey(BballAiVideo video, String prompt, List<String> inputUrls)
    {
        StringJoiner joiner = new StringJoiner("|");
        joiner.add(nullSafe(video.getVideoType()));
        joiner.add(nullSafe(video.getInputType()));
        joiner.add(nullSafe(video.getInputUrl()));
        joiner.add(nullSafe(video.getSourceImgIds()));
        joiner.add(String.valueOf(video.getPlayerId()));
        joiner.add(String.valueOf(video.getNbaStarId()));
        joiner.add(nullSafe(video.getStyle()));
        joiner.add(String.valueOf(video.getDuration()));
        joiner.add(nullSafe(prompt));
        joiner.add(String.join(",", inputUrls));
        return DigestUtils.md5DigestAsHex(joiner.toString().getBytes(StandardCharsets.UTF_8));
    }

    private String buildMatchGroup(BballAiVideo video)
    {
        return nullSafe(video.getVideoType()) + ":" + nullSafe(video.getInputType()) + ":" + nullSafe(video.getStyle());
    }

    private String nullSafe(String value)
    {
        return value == null ? "" : value;
    }
}
