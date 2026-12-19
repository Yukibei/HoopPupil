package hoop.ballshow.basketball.venue.domain;

import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

import java.util.Date;

/**
 * 场地预约对象 bball_booking
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class BballBooking extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 预约ID */
    private Long bookingId;

    /** 球场ID */
    @Excel(name = "球场ID")
    private Long courtId;

    /** 用户ID */
    @Excel(name = "用户ID")
    private Long userId;

    /** 预约日期 */
    @JsonFormat(pattern = "yyyy-MM-dd")
    @Excel(name = "预约日期", dateFormat = "yyyy-MM-dd")
    private Date bookingDate;

    /** 开始时间(HH:mm) */
    @Excel(name = "开始时间")
    private String startTime;

    /** 结束时间(HH:mm) */
    @Excel(name = "结束时间")
    private String endTime;

    /** 状态(0待确认 1已确认 2已取消 3已完成) */
    @Excel(name = "状态", readConverterExp = "0=待确认,1=已确认,2=已取消,3=已完成")
    private String status;

    /** 删除标志 */
    private String delFlag;

    /** 球场名称(关联查询用，非表字段) */
    private String courtName;

    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    public Long getBookingId() { return bookingId; }
    public void setCourtId(Long courtId) { this.courtId = courtId; }
    public Long getCourtId() { return courtId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setBookingDate(Date bookingDate) { this.bookingDate = bookingDate; }
    public Date getBookingDate() { return bookingDate; }
    public void setStartTime(String startTime) { this.startTime = startTime; }
    public String getStartTime() { return startTime; }
    public void setEndTime(String endTime) { this.endTime = endTime; }
    public String getEndTime() { return endTime; }
    public void setStatus(String status) { this.status = status; }
    public String getStatus() { return status; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }
    public void setCourtName(String courtName) { this.courtName = courtName; }
    public String getCourtName() { return courtName; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("bookingId", getBookingId())
            .append("courtId", getCourtId())
            .append("userId", getUserId())
            .append("bookingDate", getBookingDate())
            .append("startTime", getStartTime())
            .append("endTime", getEndTime())
            .append("status", getStatus())
            .append("createTime", getCreateTime())
            .toString();
    }
}
