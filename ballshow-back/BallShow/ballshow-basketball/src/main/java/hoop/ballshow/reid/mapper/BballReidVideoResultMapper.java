package hoop.ballshow.reid.mapper;

import hoop.ballshow.reid.domain.BballReidVideoResult;
import org.apache.ibatis.annotations.Param;
import java.util.List;

/**
 * 视频帧检索结果Mapper接口
 *
 * @author ballshow
 * @date 2026-03-09
 */
public interface BballReidVideoResultMapper
{
    /**
     * 查询帧检索结果
     */
    public BballReidVideoResult selectBballReidVideoResultById(Long resultId);

    /**
     * 根据任务ID查询全部帧结果
     */
    public List<BballReidVideoResult> selectResultsByTaskId(Long taskId);

    /**
     * 新增帧检索结果
     */
    public int insertBballReidVideoResult(BballReidVideoResult result);

    /**
     * 批量新增帧检索结果
     */
    public int batchInsertResults(List<BballReidVideoResult> results);

    public int deleteResultsByTaskIdsAndUserId(@Param("taskIds") Long[] taskIds,
                                                @Param("userId") Long userId);
}
