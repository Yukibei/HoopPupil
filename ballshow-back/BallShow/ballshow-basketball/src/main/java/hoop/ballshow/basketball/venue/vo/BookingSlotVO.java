package hoop.ballshow.basketball.venue.vo;

/**
 * 预约时段可用情况VO
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class BookingSlotVO
{
    /** 时段描述(如 08:00-09:00) */
    private String time;

    /** 该时段剩余可预约数 */
    private int available;

    /** 该时段总场地数 */
    private int total;

    public BookingSlotVO() {}

    public BookingSlotVO(String time, int available, int total)
    {
        this.time = time;
        this.available = available;
        this.total = total;
    }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }
    public int getAvailable() { return available; }
    public void setAvailable(int available) { this.available = available; }
    public int getTotal() { return total; }
    public void setTotal(int total) { this.total = total; }
}
