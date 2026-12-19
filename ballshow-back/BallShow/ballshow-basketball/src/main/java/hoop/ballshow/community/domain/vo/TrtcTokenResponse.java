package hoop.ballshow.community.domain.vo;

public class TrtcTokenResponse
{
    private Long sdkAppId;

    private String userId;

    private String userSig;

    private String roomId;

    private String callType;

    private Long targetUserId;

    private Long expireAt;

    public Long getSdkAppId()
    {
        return sdkAppId;
    }

    public void setSdkAppId(Long sdkAppId)
    {
        this.sdkAppId = sdkAppId;
    }

    public String getUserId()
    {
        return userId;
    }

    public void setUserId(String userId)
    {
        this.userId = userId;
    }

    public String getUserSig()
    {
        return userSig;
    }

    public void setUserSig(String userSig)
    {
        this.userSig = userSig;
    }

    public String getRoomId()
    {
        return roomId;
    }

    public void setRoomId(String roomId)
    {
        this.roomId = roomId;
    }

    public String getCallType()
    {
        return callType;
    }

    public void setCallType(String callType)
    {
        this.callType = callType;
    }

    public Long getTargetUserId()
    {
        return targetUserId;
    }

    public void setTargetUserId(Long targetUserId)
    {
        this.targetUserId = targetUserId;
    }

    public Long getExpireAt()
    {
        return expireAt;
    }

    public void setExpireAt(Long expireAt)
    {
        this.expireAt = expireAt;
    }
}
