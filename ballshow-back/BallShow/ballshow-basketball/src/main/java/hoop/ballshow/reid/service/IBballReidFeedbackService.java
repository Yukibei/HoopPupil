package hoop.ballshow.reid.service;

import hoop.ballshow.reid.domain.BballReidFeedback;
import hoop.ballshow.reid.domain.ReidFeedbackVO;
import java.util.List;
import java.util.Map;

/**
 * ReID人工纠偏Service接口
 *
 * @author ballshow
 * @date 2026-03-09
 */
public interface IBballReidFeedbackService
{
    /**
     * 提交纠偏记录
     */
    int addFeedback(BballReidFeedback feedback);

    /**
     * 查询纠偏记录列表
     */
    List<BballReidFeedback> selectFeedbackList(BballReidFeedback feedback);

    /**
     * 查询纠偏记录列表（含图片URL，用于前端展示）
     */
    List<ReidFeedbackVO> selectFeedbackListWithImg(BballReidFeedback feedback);

    /**
     * 获取纠偏统计
     */
    Map<String, Object> getFeedbackStats();
}
