package hoop.ballshow.payment.domain;

import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 积分流水对象 bball_credit_record
 *
 * @author ballshow
 */
public class BballCreditRecord extends BaseEntity {

    private static final long serialVersionUID = 1L;

    private Long recordId;
    private Long userId;
    private String changeType;
    private Integer changeAmount;
    private Integer balanceAfter;
    private String bizType;
    private String bizId;
    private String remark;

    /** 变动类型常量 */
    public static final String TYPE_CHARGE = "charge";
    public static final String TYPE_CONSUME = "consume";
    public static final String TYPE_REFUND = "refund";
    public static final String TYPE_GIFT = "gift";

    public Long getRecordId() {
        return recordId;
    }

    public void setRecordId(Long recordId) {
        this.recordId = recordId;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getChangeType() {
        return changeType;
    }

    public void setChangeType(String changeType) {
        this.changeType = changeType;
    }

    public Integer getChangeAmount() {
        return changeAmount;
    }

    public void setChangeAmount(Integer changeAmount) {
        this.changeAmount = changeAmount;
    }

    public Integer getBalanceAfter() {
        return balanceAfter;
    }

    public void setBalanceAfter(Integer balanceAfter) {
        this.balanceAfter = balanceAfter;
    }

    public String getBizType() {
        return bizType;
    }

    public void setBizType(String bizType) {
        this.bizType = bizType;
    }

    public String getBizId() {
        return bizId;
    }

    public void setBizId(String bizId) {
        this.bizId = bizId;
    }

    public String getRemark() {
        return remark;
    }

    public void setRemark(String remark) {
        this.remark = remark;
    }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("recordId", getRecordId())
                .append("userId", getUserId())
                .append("changeType", getChangeType())
                .append("changeAmount", getChangeAmount())
                .append("balanceAfter", getBalanceAfter())
                .toString();
    }
}
