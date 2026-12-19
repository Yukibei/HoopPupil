package hoop.ballshow.market.domain;

import java.util.Date;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 球鞋评价对象 bball_shoe_review
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class BballShoeReview
{
    private Long reviewId;
    private Long tradeId;
    private Long shoeId;
    private Long userId;
    private Integer rating;
    private String content;
    private String images;
    private String delFlag;
    private Date createTime;

    /** 非表字段：评价人昵称 */
    private String userName;
    /** 非表字段：评价人头像 */
    private String avatar;

    public void setReviewId(Long reviewId) { this.reviewId = reviewId; }
    public Long getReviewId() { return reviewId; }
    public void setTradeId(Long tradeId) { this.tradeId = tradeId; }
    public Long getTradeId() { return tradeId; }
    public void setShoeId(Long shoeId) { this.shoeId = shoeId; }
    public Long getShoeId() { return shoeId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setRating(Integer rating) { this.rating = rating; }
    public Integer getRating() { return rating; }
    public void setContent(String content) { this.content = content; }
    public String getContent() { return content; }
    public void setImages(String images) { this.images = images; }
    public String getImages() { return images; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getCreateTime() { return createTime; }
    public void setUserName(String userName) { this.userName = userName; }
    public String getUserName() { return userName; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
    public String getAvatar() { return avatar; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("reviewId", getReviewId())
            .append("tradeId", getTradeId())
            .append("shoeId", getShoeId())
            .append("userId", getUserId())
            .append("rating", getRating())
            .append("createTime", getCreateTime())
            .toString();
    }
}
