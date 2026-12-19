package hoop.ballshow.reid.mapper;

import hoop.ballshow.reid.domain.BballReidFeedback;
import java.util.List;
import java.util.Map;

/**
 * ReID人工纠偏记录Mapper接口
 *
 * @author ballshow
 * @date 2026-03-09
 */
public interface BballReidFeedbackMapper
{
    /**
     * 查询纠偏记录
     */
    public BballReidFeedback selectBballReidFeedbackById(Long feedbackId);

    /**
     * 查询纠偏记录列表
     */
    public List<BballReidFeedback> selectBballReidFeedbackList(BballReidFeedback feedback);

    /**
     * 新增纠偏记录
     */
    public int insertBballReidFeedback(BballReidFeedback feedback);

    /**
     * 删除纠偏记录
     */
    public int deleteBballReidFeedbackById(Long feedbackId);

    /**
     * 纠偏统计：总数、正确数、错误数
     */
    public Map<String, Object> selectFeedbackStats();

    /**
     * 纠偏统计：最近N条的正确率
     */
    public Map<String, Object> selectRecentFeedbackStats();

    /**
     * 统计纠偏总数(大屏用)
     */
    public int countAll();
}
