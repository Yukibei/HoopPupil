package hoop.ballshow.community.service.support.zego;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Objects;
import java.util.Random;

public final class ZegoTokenGenerator
{
    private static final String VERSION_PREFIX = "04";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int NONCE_LENGTH = 12;
    private static final String PRIVILEGE_KEY_LOGIN = "1";
    private static final String PRIVILEGE_KEY_PUBLISH = "2";
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private ZegoTokenGenerator()
    {
    }

    public static TokenResult generateToken04(long appId, String userId, String secret, int effectiveSeconds, String payload)
    {
        validate(appId, userId, secret, effectiveSeconds);
        long now = System.currentTimeMillis() / 1000;
        long expireAt = now + effectiveSeconds;
        byte[] nonceBytes = new byte[NONCE_LENGTH];
        new SecureRandom().nextBytes(nonceBytes);

        try
        {
            ObjectNode content = OBJECT_MAPPER.createObjectNode();
            content.put("app_id", appId);
            content.put("user_id", userId);
            content.put("ctime", now);
            content.put("expire", expireAt);
            content.put("nonce", new Random().nextInt());
            content.put("payload", payload == null ? "" : payload);

            byte[] encrypted = encrypt(OBJECT_MAPPER.writeValueAsString(content).getBytes(StandardCharsets.UTF_8), secret, nonceBytes);
            ByteBuffer buffer = ByteBuffer.allocate(13 + nonceBytes.length + encrypted.length);
            buffer.order(ByteOrder.BIG_ENDIAN);
            buffer.putLong(expireAt);
            putBytes(buffer, nonceBytes);
            putBytes(buffer, encrypted);
            buffer.put((byte) 1);
            return new TokenResult(VERSION_PREFIX + Base64.getEncoder().encodeToString(buffer.array()), expireAt);
        }
        catch (Exception e)
        {
            throw new IllegalStateException("ZEGO Token 生成失败", e);
        }
    }

    public static String buildRtcRoomPayload(String roomId, boolean allowPublish)
    {
        if (roomId == null || roomId.trim().isEmpty())
        {
            throw new IllegalArgumentException("ZEGO 房间号不能为空");
        }

        ObjectNode payload = OBJECT_MAPPER.createObjectNode();
        ObjectNode privilege = OBJECT_MAPPER.createObjectNode();
        privilege.put(PRIVILEGE_KEY_LOGIN, 1);
        privilege.put(PRIVILEGE_KEY_PUBLISH, allowPublish ? 1 : 0);
        payload.put("room_id", roomId.trim());
        payload.set("privilege", privilege);
        payload.putNull("stream_id_list");
        return payload.toString();
    }

    private static byte[] encrypt(byte[] content, String secret, byte[] nonce) throws Exception
    {
        Cipher cipher = Cipher.getInstance(TRANSFORMATION);
        cipher.init(
                Cipher.ENCRYPT_MODE,
                new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "AES"),
                new GCMParameterSpec(16 * 8, nonce)
        );
        return cipher.doFinal(content == null ? new byte[0] : content);
    }

    private static void putBytes(ByteBuffer buffer, byte[] content)
    {
        buffer.putShort((short) content.length);
        buffer.put(content);
    }

    private static void validate(long appId, String userId, String secret, int effectiveSeconds)
    {
        if (appId <= 0)
        {
            throw new IllegalArgumentException("ZEGO appId 非法");
        }
        if (userId == null || userId.trim().isEmpty() || userId.length() > 64)
        {
            throw new IllegalArgumentException("ZEGO userId 非法");
        }
        if (secret == null || secret.trim().length() != 32)
        {
            throw new IllegalArgumentException("ZEGO serverSecret 必须为 32 位字符串");
        }
        if (effectiveSeconds <= 0)
        {
            throw new IllegalArgumentException("ZEGO token 有效期必须大于 0");
        }
    }

    public static final class TokenResult
    {
        private final String token;
        private final long expireAt;

        public TokenResult(String token, long expireAt)
        {
            this.token = token;
            this.expireAt = expireAt;
        }

        public String getToken()
        {
            return token;
        }

        public long getExpireAt()
        {
            return expireAt;
        }
    }
}
