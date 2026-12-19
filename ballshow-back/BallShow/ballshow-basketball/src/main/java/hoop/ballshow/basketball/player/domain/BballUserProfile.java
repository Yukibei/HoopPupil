package hoop.ballshow.basketball.player.domain;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 用户画像对象 bball_user_profile
 *
 * @author yuki
 * @date 2026-03-03
 */
public class BballUserProfile extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 画像ID */
    private Long profileId;

    /** 系统用户ID */
    @Excel(name = "用户ID")
    private Long userId;

    /** 主队ID */
    @Excel(name = "主队ID")
    private Long favoriteTeamId;

    /** 最喜欢的球员ID */
    @Excel(name = "喜欢的球员ID")
    private Long favoritePlayerId;

    /** 个人简介 */
    @Excel(name = "个人简介")
    private String bio;

    /** 偏好位置 */
    @Excel(name = "偏好位置")
    private String preferredPosition;

    /** 水平(0业余 1校队 2半职业 3职业) */
    @Excel(name = "水平", readConverterExp = "0=业余,1=校队,2=半职业,3=职业")
    private String skillLevel;

    /** 头像框URL */
    private String avatarFrame;

    /** 个人写真URL */
    private String portraitUrl;

    /** 身高(cm) */
    private Integer height;

    /** 体重(kg) */
    private Integer weight;

    /** 球龄(年) */
    private Integer yearsPlaying;

    /** 累计检索次数 */
    @Excel(name = "检索次数")
    private Integer totalSearches;

    /** 最近检索时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date lastSearchTime;

    /** 删除标志 */
    private String delFlag;

    public void setProfileId(Long profileId)
    {
        this.profileId = profileId;
    }

    public Long getProfileId()
    {
        return profileId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setFavoriteTeamId(Long favoriteTeamId)
    {
        this.favoriteTeamId = favoriteTeamId;
    }

    public Long getFavoriteTeamId()
    {
        return favoriteTeamId;
    }

    public void setFavoritePlayerId(Long favoritePlayerId)
    {
        this.favoritePlayerId = favoritePlayerId;
    }

    public Long getFavoritePlayerId()
    {
        return favoritePlayerId;
    }

    public void setBio(String bio)
    {
        this.bio = bio;
    }

    public String getBio()
    {
        return bio;
    }

    public void setPreferredPosition(String preferredPosition)
    {
        this.preferredPosition = preferredPosition;
    }

    public String getPreferredPosition()
    {
        return preferredPosition;
    }

    public void setSkillLevel(String skillLevel)
    {
        this.skillLevel = skillLevel;
    }

    public String getSkillLevel()
    {
        return skillLevel;
    }

    public void setAvatarFrame(String avatarFrame)
    {
        this.avatarFrame = avatarFrame;
    }

    public String getAvatarFrame()
    {
        return avatarFrame;
    }

    public void setPortraitUrl(String portraitUrl)
    {
        this.portraitUrl = portraitUrl;
    }

    public String getPortraitUrl()
    {
        return portraitUrl;
    }

    public void setHeight(Integer height)
    {
        this.height = height;
    }

    public Integer getHeight()
    {
        return height;
    }

    public void setWeight(Integer weight)
    {
        this.weight = weight;
    }

    public Integer getWeight()
    {
        return weight;
    }

    public void setYearsPlaying(Integer yearsPlaying)
    {
        this.yearsPlaying = yearsPlaying;
    }

    public Integer getYearsPlaying()
    {
        return yearsPlaying;
    }

    public void setTotalSearches(Integer totalSearches)
    {
        this.totalSearches = totalSearches;
    }

    public Integer getTotalSearches()
    {
        return totalSearches;
    }

    public void setLastSearchTime(Date lastSearchTime)
    {
        this.lastSearchTime = lastSearchTime;
    }

    public Date getLastSearchTime()
    {
        return lastSearchTime;
    }

    public void setDelFlag(String delFlag)
    {
        this.delFlag = delFlag;
    }

    public String getDelFlag()
    {
        return delFlag;
    }

    @Override
    public String toString() {
        return new ToStringBuilder(this,ToStringStyle.MULTI_LINE_STYLE)
                .append("profileId", getProfileId())
                .append("userId", getUserId())
                .append("favoriteTeamId", getFavoriteTeamId())
                .append("favoritePlayerId", getFavoritePlayerId())
                .append("bio", getBio())
                .append("preferredPosition", getPreferredPosition())
                .append("skillLevel", getSkillLevel())
                .append("avatarFrame", getAvatarFrame())
                .append("portraitUrl", getPortraitUrl())
                .append("height", getHeight())
                .append("weight", getWeight())
                .append("yearsPlaying", getYearsPlaying())
                .append("totalSearches", getTotalSearches())
                .append("lastSearchTime", getLastSearchTime())
                .append("remark", getRemark())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .append("updateBy", getUpdateBy())
                .append("updateTime", getUpdateTime())
                .append("delFlag", getDelFlag())
                .toString();
    }
}
