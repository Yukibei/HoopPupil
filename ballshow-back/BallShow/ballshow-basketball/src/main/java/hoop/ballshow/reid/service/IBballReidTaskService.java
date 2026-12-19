package hoop.ballshow.reid.service;

import hoop.ballshow.reid.domain.BballReidTask;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

/**
 * ReID检索任务Service接口
 *
 * @author ballshow
 * @date 2026-03-03
 */
public interface IBballReidTaskService
{
    /**
     * 提交ReID检索任务
     *
     * @param file    查询图片
     * @param topK    返回数量
     * @param matchId 关联比赛ID（可空）
     * @return 任务ID
     */
    public Long submitTask(MultipartFile file, Integer topK, Long matchId);

    /**
     * 查询任务状态和结果
     */
    public BballReidTask getTaskById(Long taskId);

    /**
     * 历史检索记录（分页）
     */
    public List<BballReidTask> getTaskHistory(BballReidTask query);

    /**
     * 删除检索记录
     */
    public int deleteTaskById(Long taskId);

    /**
     * 批量删除检索记录
     */
    public int deleteTaskByIds(Long[] taskIds);
}
