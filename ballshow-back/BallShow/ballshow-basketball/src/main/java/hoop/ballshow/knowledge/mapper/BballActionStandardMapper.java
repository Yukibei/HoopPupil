package hoop.ballshow.knowledge.mapper;

import java.util.List;
import hoop.ballshow.knowledge.domain.BballActionStandard;

/**
 * 动作标准知识库Mapper接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface BballActionStandardMapper
{
    /**
     * 查询动作标准列表
     *
     * @param bballActionStandard 查询条件
     * @return 动作标准集合
     */
    public List<BballActionStandard> selectList(BballActionStandard bballActionStandard);

    /**
     * 查询动作标准详情
     *
     * @param actionId 动作标准ID
     * @return 动作标准
     */
    public BballActionStandard selectById(Long actionId);

    /**
     * 根据动作类型查询标准
     *
     * @param actionType 动作类型
     * @return 动作标准
     */
    public BballActionStandard selectByActionType(String actionType);
}
