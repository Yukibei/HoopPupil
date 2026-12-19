package hoop.ballshow.ai.client;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 火山引擎 OpenAPI HMAC-SHA256 签名工具
 * <p>
 * 用于即梦AI等火山引擎视觉服务的请求签名。
 * 签名流程：kSecret -> kDate -> kRegion -> kService -> kSigning -> signature
 * </p>
 *
 * @author ballshow
 * @date 2026-03-16
 */
public class VolcengineSigner
{
    private static final String ALGORITHM = "HMAC-SHA256";
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");
    private static final DateTimeFormatter STAMP_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final String accessKey;
    private final String secretKey;
    private final String region;
    private final String service;
    private final String host;

    public VolcengineSigner(String accessKey, String secretKey,
                            String region, String service, String host)
    {
        this.accessKey = accessKey;
        this.secretKey = secretKey;
        this.region = region;
        this.service = service;
        this.host = host;
    }

    /**
     * 对请求进行签名，返回需要设置的 HTTP 请求头
     *
     * @param queryString URL查询字符串 (如 "Action=CVSync2AsyncSubmitTask&Version=2022-08-31")
     * @param body        请求体 JSON 字符串
     * @return 包含 Authorization, X-Date, X-Content-Sha256, Content-Type, Host 的 Headers
     */
    public Map<String, String> sign(String queryString, String body)
    {
        ZonedDateTime now = ZonedDateTime.now(ZoneOffset.UTC);
        String xDate = now.format(DATE_FMT);
        String dateStamp = now.format(STAMP_FMT);
        String credentialScope = dateStamp + "/" + region + "/" + service + "/request";

        String payloadHash = sha256Hex(body);

        // 规范请求 (Canonical Request)
        String canonicalHeaders = "content-type:application/json\n"
                + "host:" + host + "\n"
                + "x-content-sha256:" + payloadHash + "\n"
                + "x-date:" + xDate;
        String signedHeaders = "content-type;host;x-content-sha256;x-date";

        String canonicalRequest = "POST\n"
                + "/\n"
                + queryString + "\n"
                + canonicalHeaders + "\n"
                + "\n"
                + signedHeaders + "\n"
                + payloadHash;

        // 待签名字符串 (String to Sign)
        String stringToSign = ALGORITHM + "\n"
                + xDate + "\n"
                + credentialScope + "\n"
                + sha256Hex(canonicalRequest);

        // 派生签名密钥
        byte[] kDate = hmacSha256(secretKey.getBytes(StandardCharsets.UTF_8), dateStamp);
        byte[] kRegion = hmacSha256(kDate, region);
        byte[] kService = hmacSha256(kRegion, service);
        byte[] kSigning = hmacSha256(kService, "request");

        String signature = hex(hmacSha256(kSigning, stringToSign));

        // 构建请求头
        String authorization = ALGORITHM
                + " Credential=" + accessKey + "/" + credentialScope
                + ", SignedHeaders=" + signedHeaders
                + ", Signature=" + signature;

        // 构建请求头（不显式设置Host，由HttpURLConnection自动管理，避免冲突）
        Map<String, String> headers = new LinkedHashMap<>();
        headers.put("Content-Type", "application/json");
        headers.put("X-Date", xDate);
        headers.put("X-Content-Sha256", payloadHash);
        headers.put("Authorization", authorization);
        return headers;
    }

    private static byte[] hmacSha256(byte[] key, String data)
    {
        try
        {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        }
        catch (Exception e)
        {
            throw new RuntimeException("HMAC-SHA256签名失败", e);
        }
    }

    private static String sha256Hex(String data)
    {
        try
        {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(data.getBytes(StandardCharsets.UTF_8));
            return hex(hash);
        }
        catch (Exception e)
        {
            throw new RuntimeException("SHA-256计算失败", e);
        }
    }

    private static String hex(byte[] bytes)
    {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes)
        {
            sb.append(String.format("%02x", b & 0xff));
        }
        return sb.toString();
    }
}
