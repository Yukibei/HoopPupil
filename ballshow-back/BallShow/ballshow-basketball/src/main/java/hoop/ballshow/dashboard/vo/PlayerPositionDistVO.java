package hoop.ballshow.dashboard.vo;

import java.io.Serializable;

/**
 * 球员位置分布VO
 */
public class PlayerPositionDistVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String position;
    private int count;

    public String getPosition() { return position; }
    public void setPosition(String position) { this.position = position; }
    public int getCount() { return count; }
    public void setCount(int count) { this.count = count; }
}
