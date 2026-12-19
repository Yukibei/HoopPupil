package hoop.ballshow.market.domain;

import java.math.BigDecimal;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 球鞋交易对象 bball_shoe_trade
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class BballShoeTrade extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 交易ID */
    private Long tradeId;

    /** 球鞋ID */
    @Excel(name = "球鞋ID")
    private Long shoeId;

    /** 类型(sell/buy) */
    @Excel(name = "交易类型", readConverterExp = "sell=出售,buy=求购")
    private String tradeType;

    /** 买家用户ID */
    @Excel(name = "买家ID")
    private Long buyerId;

    /** 卖家用户ID */
    @Excel(name = "卖家ID")
    private Long sellerId;

    /** 成交价 */
    @Excel(name = "成交价(元)")
    private BigDecimal price;

    /** 状态(0待付款 1已付款 2已发货 3已完成 4已取消) */
    @Excel(name = "状态", readConverterExp = "0=待付款,1=已付款,2=已发货,3=已完成,4=已取消")
    private String status;

    /** 删除标志 */
    private String delFlag;

    /** 球鞋名称(关联查询用，非表字段) */
    private String shoeName;

    /** 球鞋封面(关联查询用，非表字段) */
    private String coverImg;

    /** 品牌(关联查询用，非表字段) */
    private String brand;

    /** 尺码(关联查询用，非表字段) */
    private String size;

    /** 成色(关联查询用，非表字段) */
    private String condition;

    /** 关联订单号 */
    private String orderNo;

    /** 支付渠道(mock/alipay/transfer) */
    private String payChannel;

    /** 支付时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date payTime;

    /** 支付截止时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date expireTime;

    /** 物流单号 */
    private String shipNo;

    /** 收货地址 */
    private String address;

    /** 乐观锁版本号 */
    private Integer version;

    public void setTradeId(Long tradeId) { this.tradeId = tradeId; }
    public Long getTradeId() { return tradeId; }
    public void setShoeId(Long shoeId) { this.shoeId = shoeId; }
    public Long getShoeId() { return shoeId; }
    public void setTradeType(String tradeType) { this.tradeType = tradeType; }
    public String getTradeType() { return tradeType; }
    public void setBuyerId(Long buyerId) { this.buyerId = buyerId; }
    public Long getBuyerId() { return buyerId; }
    public void setSellerId(Long sellerId) { this.sellerId = sellerId; }
    public Long getSellerId() { return sellerId; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getPrice() { return price; }
    public void setStatus(String status) { this.status = status; }
    public String getStatus() { return status; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }
    public void setShoeName(String shoeName) { this.shoeName = shoeName; }
    public String getShoeName() { return shoeName; }
    public void setCoverImg(String coverImg) { this.coverImg = coverImg; }
    public String getCoverImg() { return coverImg; }
    public void setBrand(String brand) { this.brand = brand; }
    public String getBrand() { return brand; }
    public void setSize(String size) { this.size = size; }
    public String getSize() { return size; }
    public void setCondition(String condition) { this.condition = condition; }
    public String getCondition() { return condition; }
    public void setOrderNo(String orderNo) { this.orderNo = orderNo; }
    public String getOrderNo() { return orderNo; }
    public void setPayChannel(String payChannel) { this.payChannel = payChannel; }
    public String getPayChannel() { return payChannel; }
    public void setPayTime(Date payTime) { this.payTime = payTime; }
    public Date getPayTime() { return payTime; }
    public void setExpireTime(Date expireTime) { this.expireTime = expireTime; }
    public Date getExpireTime() { return expireTime; }
    public void setShipNo(String shipNo) { this.shipNo = shipNo; }
    public String getShipNo() { return shipNo; }
    public void setAddress(String address) { this.address = address; }
    public String getAddress() { return address; }
    public void setVersion(Integer version) { this.version = version; }
    public Integer getVersion() { return version; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("tradeId", getTradeId())
            .append("shoeId", getShoeId())
            .append("tradeType", getTradeType())
            .append("buyerId", getBuyerId())
            .append("sellerId", getSellerId())
            .append("price", getPrice())
            .append("status", getStatus())
            .append("orderNo", getOrderNo())
            .append("payChannel", getPayChannel())
            .append("createTime", getCreateTime())
            .toString();
    }
}
