package hoop.ballshow.market.domain;

import java.util.Date;

/**
 * 球鞋收藏对象 bball_shoe_favorite
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class BballShoeFavorite
{
    private Long favoriteId;
    private Long userId;
    private Long shoeId;
    private Date createTime;

    public void setFavoriteId(Long favoriteId) { this.favoriteId = favoriteId; }
    public Long getFavoriteId() { return favoriteId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setShoeId(Long shoeId) { this.shoeId = shoeId; }
    public Long getShoeId() { return shoeId; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getCreateTime() { return createTime; }
}
