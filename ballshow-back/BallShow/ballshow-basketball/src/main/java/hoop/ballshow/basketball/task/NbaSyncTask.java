package hoop.ballshow.basketball.task;

import hoop.ballshow.basketball.service.impl.NbaExternalSyncService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;

@Component("nbaSyncTask")
public class NbaSyncTask
{
    private static final Logger log = LoggerFactory.getLogger(NbaSyncTask.class);

    @Resource
    private NbaExternalSyncService nbaExternalSyncService;

    public void syncTeams()
    {
        log.info("开始执行 NBA 球队外部同步任务");
        nbaExternalSyncService.syncTeams();
    }

    public void syncPlayers()
    {
        log.info("开始执行 NBA 球员外部同步任务");
        nbaExternalSyncService.syncPlayers();
    }

    public void syncAll()
    {
        log.info("开始执行 NBA 球员/球队全量外部同步任务");
        nbaExternalSyncService.syncAll();
    }
}
