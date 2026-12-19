package hoop.ballshow.dashboard.vo;

import java.io.Serializable;

/**
 * 用户地域分布VO（用于地图热力图）
 */
public class UserLocationVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String province;
    private String city;
    private int userCount;
    private int searchCount;

    public String getProvince() { return province; }
    public void setProvince(String province) { this.province = province; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public int getUserCount() { return userCount; }
    public void setUserCount(int userCount) { this.userCount = userCount; }
    public int getSearchCount() { return searchCount; }
    public void setSearchCount(int searchCount) { this.searchCount = searchCount; }
}
