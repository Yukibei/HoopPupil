package hoop.ballshow.dashboard.vo;

import java.io.Serializable;

/**
 * 最近系统动态VO
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class RecentActivityVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 动态类型(reid/post/comment) */
    private String type;

    /** 动态描述 */
    private String content;

    /** 时间 */
    private String time;

    public String getType()
    {
        return type;
    }

    public void setType(String type)
    {
        this.type = type;
    }

    public String getContent()
    {
        return content;
    }

    public void setContent(String content)
    {
        this.content = content;
    }

    public String getTime()
    {
        return time;
    }

    public void setTime(String time)
    {
        this.time = time;
    }
}
