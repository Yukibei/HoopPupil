package hoop.ballshow.ai.clip.support;

public final class ClipTaskLimits
{
    public static final long MAX_VIDEO_SIZE_BYTES = 500L * 1024 * 1024;

    /** 工作室模式单次合成最大事件数,超出报 clip.events.too_many */
    public static final int MAX_COMPOSE_EVENTS = 30;

    /** 工作室模式 events 最低保留数(0 = 不限,但必须大于 0 才能合成) */
    public static final int MIN_COMPOSE_EVENTS = 1;

    /** 草稿过期时长(小时) — 与定时任务对齐 */
    public static final int DRAFT_EXPIRE_HOURS = 24;

    private ClipTaskLimits()
    {
    }
}
