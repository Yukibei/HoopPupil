package hoop.ballshow.market.domain;

import java.math.BigDecimal;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 球鞋商品对象 bball_shoe
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class BballShoe extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 球鞋ID */
    private Long shoeId;

    /** 球鞋名称 */
    @Excel(name = "球鞋名称")
    private String shoeName;

    /** 品牌 */
    @Excel(name = "品牌")
    private String brand;

    /** 型号 */
    @Excel(name = "型号")
    private String model;

    /** 尺码 */
    @Excel(name = "尺码")
    private String size;

    /** 配色 */
    @Excel(name = "配色")
    private String color;

    /** 价格(元) */
    @Excel(name = "价格(元)")
    private BigDecimal price;

    /** 原价 */
    private BigDecimal originalPrice;

    /** 主图 */
    private String coverImg;

    /** 图片列表(逗号分隔) */
    private String images;

    /** 成色: new/like_new/used */
    @Excel(name = "成色", readConverterExp = "new=全新,like_new=几乎全新,used=二手")
    private String condition;

    /** 描述 */
    private String description;

    /** 卖家用户ID */
    @Excel(name = "卖家ID")
    private Long sellerId;

    /** 状态(0上架 1下架 2已售) */
    @Excel(name = "状态", readConverterExp = "0=上架,1=下架,2=已售")
    private String status;

    /** 浏览量 */
    @Excel(name = "浏览量")
    private Integer viewCount;

    /** 库存数量 */
    private Integer stock;

    /** 删除标志 */
    private String delFlag;

    public void setShoeId(Long shoeId) { this.shoeId = shoeId; }
    public Long getShoeId() { return shoeId; }
    public void setShoeName(String shoeName) { this.shoeName = shoeName; }
    public String getShoeName() { return shoeName; }
    public void setBrand(String brand) { this.brand = brand; }
    public String getBrand() { return brand; }
    public void setModel(String model) { this.model = model; }
    public String getModel() { return model; }
    public void setSize(String size) { this.size = size; }
    public String getSize() { return size; }
    public void setColor(String color) { this.color = color; }
    public String getColor() { return color; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getPrice() { return price; }
    public void setOriginalPrice(BigDecimal originalPrice) { this.originalPrice = originalPrice; }
    public BigDecimal getOriginalPrice() { return originalPrice; }
    public void setCoverImg(String coverImg) { this.coverImg = coverImg; }
    public String getCoverImg() { return coverImg; }
    public void setImages(String images) { this.images = images; }
    public String getImages() { return images; }
    public void setCondition(String condition) { this.condition = condition; }
    public String getCondition() { return condition; }
    public void setDescription(String description) { this.description = description; }
    public String getDescription() { return description; }
    public void setSellerId(Long sellerId) { this.sellerId = sellerId; }
    public Long getSellerId() { return sellerId; }
    public void setStatus(String status) { this.status = status; }
    public String getStatus() { return status; }
    public void setViewCount(Integer viewCount) { this.viewCount = viewCount; }
    public Integer getViewCount() { return viewCount; }
    public void setStock(Integer stock) { this.stock = stock; }
    public Integer getStock() { return stock; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("shoeId", getShoeId())
            .append("shoeName", getShoeName())
            .append("brand", getBrand())
            .append("price", getPrice())
            .append("stock", getStock())
            .append("sellerId", getSellerId())
            .append("status", getStatus())
            .append("createTime", getCreateTime())
            .toString();
    }
}
