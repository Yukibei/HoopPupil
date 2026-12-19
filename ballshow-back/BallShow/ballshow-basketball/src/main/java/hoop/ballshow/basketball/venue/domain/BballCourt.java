package hoop.ballshow.basketball.venue.domain;

import java.math.BigDecimal;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 篮球场信息对象 bball_court
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class BballCourt extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 球场ID */
    private Long courtId;

    /** 球场名称 */
    @Excel(name = "球场名称")
    private String courtName;

    /** 详细地址 */
    @Excel(name = "地址")
    private String address;

    /** 经度 */
    private BigDecimal longitude;

    /** 纬度 */
    private BigDecimal latitude;

    /** 场地数量 */
    @Excel(name = "场地数量")
    private Integer courtCount;

    /** 开放时间 */
    @Excel(name = "开放时间")
    private String openTime;

    /** 关闭时间 */
    @Excel(name = "关闭时间")
    private String closeTime;

    /** 每小时价格(元) */
    @Excel(name = "价格(元/小时)")
    private BigDecimal price;

    private BigDecimal minPrice;

    private BigDecimal maxPrice;

    /** 场地图片 */
    private String coverImg;

    /** 联系电话 */
    @Excel(name = "联系电话")
    private String phone;

    /** 场地描述 */
    private String description;

    /** 状态(0正常 1停用) */
    @Excel(name = "状态", readConverterExp = "0=正常,1=停用")
    private String status;

    /** 删除标志 */
    private String delFlag;

    private String bookingDate;

    public void setCourtId(Long courtId) { this.courtId = courtId; }
    public Long getCourtId() { return courtId; }
    public void setCourtName(String courtName) { this.courtName = courtName; }
    public String getCourtName() { return courtName; }
    public void setAddress(String address) { this.address = address; }
    public String getAddress() { return address; }
    public void setLongitude(BigDecimal longitude) { this.longitude = longitude; }
    public BigDecimal getLongitude() { return longitude; }
    public void setLatitude(BigDecimal latitude) { this.latitude = latitude; }
    public BigDecimal getLatitude() { return latitude; }
    public void setCourtCount(Integer courtCount) { this.courtCount = courtCount; }
    public Integer getCourtCount() { return courtCount; }
    public void setOpenTime(String openTime) { this.openTime = openTime; }
    public String getOpenTime() { return openTime; }
    public void setCloseTime(String closeTime) { this.closeTime = closeTime; }
    public String getCloseTime() { return closeTime; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getPrice() { return price; }
    public void setMinPrice(BigDecimal minPrice) { this.minPrice = minPrice; }
    public BigDecimal getMinPrice() { return minPrice; }
    public void setMaxPrice(BigDecimal maxPrice) { this.maxPrice = maxPrice; }
    public BigDecimal getMaxPrice() { return maxPrice; }
    public void setBookingDate(String bookingDate) { this.bookingDate = bookingDate; }
    public String getBookingDate() { return bookingDate; }
    public void setCoverImg(String coverImg) { this.coverImg = coverImg; }
    public String getCoverImg() { return coverImg; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getPhone() { return phone; }
    public void setDescription(String description) { this.description = description; }
    public String getDescription() { return description; }
    public void setStatus(String status) { this.status = status; }
    public String getStatus() { return status; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("courtId", getCourtId())
            .append("courtName", getCourtName())
            .append("address", getAddress())
            .append("courtCount", getCourtCount())
            .append("price", getPrice())
            .append("status", getStatus())
            .append("createTime", getCreateTime())
            .toString();
    }
}
