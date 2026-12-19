package hoop.ballshow.community.service.impl;

import hoop.ballshow.community.domain.vo.RtcTokenRequest;
import hoop.ballshow.community.domain.vo.RtcTokenResponse;
import hoop.ballshow.community.domain.vo.TrtcTokenRequest;
import hoop.ballshow.community.domain.vo.TrtcTokenResponse;
import hoop.ballshow.community.service.IRtcTokenService;
import hoop.ballshow.community.service.ITrtcTokenService;
import hoop.ballshow.community.service.support.zego.ZegoTokenGenerator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class RtcTokenServiceImpl implements IRtcTokenService
{
    @Value("${rtc.provider:zego}")
    private String provider;

    @Value("${zego.appId:0}")
    private long zegoAppId;

    @Value("${zego.serverSecret:}")
    private String zegoServerSecret;

    @Value("${zego.expireSeconds:3600}")
    private int zegoExpireSeconds;

    @Autowired(required = false)
    private ITrtcTokenService trtcTokenService;

    @Override
    public RtcTokenResponse createToken(Long userId, RtcTokenRequest request)
    {
        String providerName = normalizeProvider(provider);
        if ("trtc".equals(providerName))
        {
            return createTrtcCompatibleToken(userId, request);
        }
        if ("zego".equals(providerName))
        {
            return createZegoToken(userId, request);
        }
        throw new IllegalStateException("未支持的 rtc.provider 配置: " + providerName);
    }

    private RtcTokenResponse createTrtcCompatibleToken(Long userId, RtcTokenRequest request)
    {
        if (trtcTokenService == null)
        {
            throw new IllegalStateException("TRTC Token 服务不可用");
        }

        TrtcTokenRequest trtcRequest = new TrtcTokenRequest();
        if (request != null)
        {
            trtcRequest.setRoomId(request.getRoomId());
            trtcRequest.setCallType(request.getCallType());
            trtcRequest.setTargetUserId(request.getTargetUserId());
        }

        TrtcTokenResponse trtcResponse = trtcTokenService.createToken(userId, trtcRequest);
        RtcTokenResponse response = new RtcTokenResponse();
        response.setProvider("trtc");
        response.setAppId(trtcResponse.getSdkAppId());
        response.setUserId(trtcResponse.getUserId());
        response.setToken(trtcResponse.getUserSig());
        response.setRoomId(trtcResponse.getRoomId());
        response.setCallType(trtcResponse.getCallType());
        response.setTargetUserId(trtcResponse.getTargetUserId());
        response.setExpireAt(trtcResponse.getExpireAt());
        return response;
    }

    private RtcTokenResponse createZegoToken(Long userId, RtcTokenRequest request)
    {
        if (userId == null)
        {
            throw new IllegalArgumentException("用户未登录");
        }
        if (zegoAppId <= 0)
        {
            throw new IllegalStateException("ZEGO appId 未配置");
        }
        if (zegoServerSecret == null || zegoServerSecret.trim().isEmpty())
        {
            throw new IllegalStateException("ZEGO serverSecret 未配置");
        }

        long now = System.currentTimeMillis() / 1000;
        int effectiveExpireSeconds = Math.max(zegoExpireSeconds, 300);
        String roomId = request != null && request.getRoomId() != null && !request.getRoomId().trim().isEmpty()
                ? request.getRoomId().trim()
                : "call-" + userId + "-" + System.currentTimeMillis();
        String callType = request != null ? request.getCallType() : null;
        Long targetUserId = request != null ? request.getTargetUserId() : null;
        String userIdText = String.valueOf(userId);
        String payload = ZegoTokenGenerator.buildRtcRoomPayload(roomId, true);
        ZegoTokenGenerator.TokenResult tokenResult = ZegoTokenGenerator.generateToken04(
                zegoAppId,
                userIdText,
                zegoServerSecret.trim(),
                effectiveExpireSeconds,
                payload
        );

        RtcTokenResponse response = new RtcTokenResponse();
        response.setProvider("zego");
        response.setAppId(zegoAppId);
        response.setUserId(userIdText);
        response.setToken(tokenResult.getToken());
        response.setRoomId(roomId);
        response.setCallType(callType);
        response.setTargetUserId(targetUserId);
        response.setExpireAt(Math.max(tokenResult.getExpireAt(), now + effectiveExpireSeconds));
        return response;
    }

    private String normalizeProvider(String value)
    {
        if (value == null || value.trim().isEmpty())
        {
            return "zego";
        }
        return value.trim().toLowerCase();
    }
}
