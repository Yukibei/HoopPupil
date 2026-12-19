package hoop.ballshow.ai.domain;

import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * AI头像任务对象 bball_ai_avatar
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class BballAiAvatar extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 头像ID */
    private Long avatarId;

    /** 用户ID */
    @Excel(name = "用户ID")
    private Long userId;

    /** 原始照片路径 */
    private String sourceImg;

    /** 生成头像路径 */
    private String resultImg;

    /** 风格(slam_dunk/kuroko/youth) */
    @Excel(name = "风格", readConverterExp = "slam_dunk=灌篮高手,kuroko=黑子的篮球,youth=热血青春")
    private String style;

    /** 状态(0处理中 1成功 2失败) */
    @Excel(name = "状态", readConverterExp = "0=处理中,1=成功,2=失败")
    private String status;

    /** AI提供商 */
    private String provider;

    /** 外部任务ID */
    private String providerTaskId;

    /** 耗时(ms) */
    private Integer costMs;

    /** 错误信息 */
    private String errorMsg;

    /** 删除标志 */
    private String delFlag;

    public void setAvatarId(Long avatarId) { this.avatarId = avatarId; }
    public Long getAvatarId() { return avatarId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setSourceImg(String sourceImg) { this.sourceImg = sourceImg; }
    public String getSourceImg() { return sourceImg; }
    public void setResultImg(String resultImg) { this.resultImg = resultImg; }
    public String getResultImg() { return resultImg; }
    public void setStyle(String style) { this.style = style; }
    public String getStyle() { return style; }
    public void setStatus(String status) { this.status = status; }
    public String getStatus() { return status; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getProvider() { return provider; }
    public void setProviderTaskId(String providerTaskId) { this.providerTaskId = providerTaskId; }
    public String getProviderTaskId() { return providerTaskId; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }
    public Integer getCostMs() { return costMs; }
    public void setErrorMsg(String errorMsg) { this.errorMsg = errorMsg; }
    public String getErrorMsg() { return errorMsg; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("avatarId", getAvatarId())
            .append("userId", getUserId())
            .append("style", getStyle())
            .append("status", getStatus())
            .append("resultImg", getResultImg())
            .append("createTime", getCreateTime())
            .toString();
    }
}
