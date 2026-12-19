package hoop.ballshow.community.service.impl;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.zip.Deflater;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import hoop.ballshow.community.domain.vo.TrtcTokenRequest;
import hoop.ballshow.community.domain.vo.TrtcTokenResponse;
import hoop.ballshow.community.service.ITrtcTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class TrtcTokenServiceImpl implements ITrtcTokenService
{
    @Value("${trtc.sdkAppId:0}")
    private long sdkAppId;

    @Value("${trtc.secretKey:}")
    private String secretKey;

    @Value("${trtc.expireSeconds:3600}")
    private long expireSeconds;

    @Override
    public TrtcTokenResponse createToken(Long userId, TrtcTokenRequest request)
    {
        if (sdkAppId <= 0)
        {
            throw new IllegalStateException("TRTC sdkAppId 未配置");
        }
        if (secretKey == null || secretKey.trim().isEmpty())
        {
            throw new IllegalStateException("TRTC secretKey 未配置");
        }
        if (userId == null)
        {
            throw new IllegalArgumentException("用户未登录");
        }

        long now = System.currentTimeMillis() / 1000;
        long effectiveExpireSeconds = Math.max(expireSeconds, 300);
        long expireAt = now + effectiveExpireSeconds;
        String roomId = request != null && request.getRoomId() != null && !request.getRoomId().trim().isEmpty()
                ? request.getRoomId().trim()
                : "call-" + userId + "-" + System.currentTimeMillis();
        String callType = request != null ? request.getCallType() : null;
        Long targetUserId = request != null ? request.getTargetUserId() : null;
        String userIdText = String.valueOf(userId);

        TrtcTokenResponse response = new TrtcTokenResponse();
        response.setSdkAppId(sdkAppId);
        response.setUserId(userIdText);
        response.setUserSig(buildUserSig(userIdText, now, effectiveExpireSeconds));
        response.setRoomId(roomId);
        response.setCallType(callType);
        response.setTargetUserId(targetUserId);
        response.setExpireAt(expireAt);
        return response;
    }

    private String buildUserSig(String userId, long now, long expireSeconds)
    {
        try
        {
            String content = String.format(
                    "TLS.identifier:%s\nTLS.sdkappid:%d\nTLS.time:%d\nTLS.expire:%d\n",
                    userId,
                    sdkAppId,
                    now,
                    expireSeconds
            );
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String sig = Base64.getEncoder().encodeToString(mac.doFinal(content.getBytes(StandardCharsets.UTF_8)));

            String json = String.format(
                    "{\"TLS.ver\":\"2.0\",\"TLS.identifier\":\"%s\",\"TLS.sdkappid\":%d,\"TLS.expire\":%d,\"TLS.time\":%d,\"TLS.sig\":\"%s\"}",
                    userId,
                    sdkAppId,
                    expireSeconds,
                    now,
                    sig
            );
            return compressAndBase64(json);
        }
        catch (Exception e)
        {
            throw new IllegalStateException("TRTC UserSig 生成失败", e);
        }
    }

    private String compressAndBase64(String data) throws Exception
    {
        byte[] input = data.getBytes(StandardCharsets.UTF_8);
        Deflater compressor = new Deflater();
        compressor.setInput(input);
        compressor.finish();
        byte[] buffer = new byte[input.length + 256];
        int compressedLength = compressor.deflate(buffer);
        compressor.end();
        byte[] output = new byte[compressedLength];
        System.arraycopy(buffer, 0, output, 0, compressedLength);
        return Base64.getEncoder().withoutPadding().encodeToString(output)
                .replace('+', '*')
                .replace('/', '-')
                .replace('=', '_');
    }
}
