package hoop.ballshow.training.vo;

/**
 * 成就VO（合并已解锁/未解锁状态）
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class AchievementVO
{
    /** 成就标识 */
    private String achievementKey;

    /** 成就名称 */
    private String name;

    /** 图标 */
    private String icon;

    /** 成就描述 */
    private String description;

    /** 是否已解锁 */
    private Boolean unlocked;

    /** 解锁时间 yyyy-MM-dd */
    private String unlockedAt;

    /** 达成进度(0.0~1.0)，已解锁时为1.0 */
    private Double progress;

    public String getAchievementKey()
    {
        return achievementKey;
    }

    public void setAchievementKey(String achievementKey)
    {
        this.achievementKey = achievementKey;
    }

    public String getName()
    {
        return name;
    }

    public void setName(String name)
    {
        this.name = name;
    }

    public String getIcon()
    {
        return icon;
    }

    public void setIcon(String icon)
    {
        this.icon = icon;
    }

    public String getDescription()
    {
        return description;
    }

    public void setDescription(String description)
    {
        this.description = description;
    }

    public Boolean getUnlocked()
    {
        return unlocked;
    }

    public void setUnlocked(Boolean unlocked)
    {
        this.unlocked = unlocked;
    }

    public String getUnlockedAt()
    {
        return unlockedAt;
    }

    public void setUnlockedAt(String unlockedAt)
    {
        this.unlockedAt = unlockedAt;
    }

    public Double getProgress()
    {
        return progress;
    }

    public void setProgress(Double progress)
    {
        this.progress = progress;
    }
}
