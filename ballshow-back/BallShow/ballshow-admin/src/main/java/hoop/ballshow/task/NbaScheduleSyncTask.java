package hoop.ballshow.task;

import hoop.ballshow.dashboard.service.IDashboardService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Component
public class NbaScheduleSyncTask
{
    private static final Logger log = LoggerFactory.getLogger(NbaScheduleSyncTask.class);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Resource
    private IDashboardService dashboardService;

    /**
     * 今日赛程滚动同步（每 20 分钟），推动进行中/完赛数据落库。
     */
    @Scheduled(cron = "${ballshow.nba-schedule-sync-cron:0 0/20 * * * ?}")
    public void syncTodaySchedule()
    {
        try
        {
            List<Map<String, Object>> matches = dashboardService.refreshNbaSchedule();
            if (!matches.isEmpty())
            {
                log.info("NBA 今日赛程定时同步完成，同步场次={}", matches.size());
            }
        }
        catch (Exception e)
        {
            log.error("NBA 今日赛程定时同步异常", e);
        }
    }

    /**
     * 凌晨回补前一日赛程（确保前一日所有已完赛数据完整入库）。
     * 默认每日凌晨 3:15 执行。
     */
    @Scheduled(cron = "${ballshow.nba-schedule-backfill-cron:0 15 3 * * ?}")
    public void backfillYesterdaySchedule()
    {
        try
        {
            String yesterday = LocalDate.now().minusDays(1).format(DATE_FMT);
            List<Map<String, Object>> matches = dashboardService.refreshScheduleByDate(yesterday);
            if (!matches.isEmpty())
            {
                log.info("NBA 前一日赛程回补完成 date={}，同步场次={}", yesterday, matches.size());
            }
            else
            {
                log.info("NBA 前一日赛程回补 date={}，无比赛数据", yesterday);
            }
        }
        catch (Exception e)
        {
            log.error("NBA 前一日赛程回补异常", e);
        }
    }
}
