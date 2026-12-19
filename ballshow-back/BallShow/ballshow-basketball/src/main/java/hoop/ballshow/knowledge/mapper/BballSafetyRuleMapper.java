package hoop.ballshow.knowledge.mapper;

import java.util.List;
import hoop.ballshow.knowledge.domain.BballSafetyRule;

/**
 * 安全规则Mapper接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface BballSafetyRuleMapper
{
    /**
     * 查询安全规则列表
     *
     * @param bballSafetyRule 查询条件
     * @return 安全规则集合
     */
    public List<BballSafetyRule> selectList(BballSafetyRule bballSafetyRule);

    /**
     * 查询安全规则详情
     *
     * @param ruleId 规则ID
     * @return 安全规则
     */
    public BballSafetyRule selectById(Long ruleId);

    /**
     * 根据关节名称查询安全规则
     *
     * @param jointName 关节名称
     * @return 安全规则列表
     */
    public List<BballSafetyRule> selectByJointName(String jointName);

    /**
     * 根据动作类型查询安全规则
     *
     * @param actionType 动作类型
     * @return 安全规则列表
     */
    public List<BballSafetyRule> selectByActionType(String actionType);
}
