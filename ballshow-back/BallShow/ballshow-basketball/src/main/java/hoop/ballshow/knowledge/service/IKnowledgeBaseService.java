package hoop.ballshow.knowledge.service;

import hoop.ballshow.knowledge.domain.BballActionStandard;
import hoop.ballshow.knowledge.domain.BballSafetyRule;

import java.util.List;

/**
 * 动作标准与安全规则知识库Service接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface IKnowledgeBaseService
{
    /**
     * 查询所有动作标准列表
     *
     * @return 动作标准集合
     */
    List<BballActionStandard> listActionStandards();

    /**
     * 查询动作标准详情
     *
     * @param actionId 动作标准ID
     * @return 动作标准
     */
    BballActionStandard getActionStandard(Long actionId);

    /**
     * 根据动作类型查询标准
     *
     * @param actionType 动作类型（shoot/dribble/pass/defend/layup/dunk）
     * @return 动作标准
     */
    BballActionStandard getByActionType(String actionType);

    /**
     * 查询所有安全规则列表
     *
     * @return 安全规则集合
     */
    List<BballSafetyRule> listSafetyRules();

    /**
     * 查询安全规则详情
     *
     * @param ruleId 规则ID
     * @return 安全规则
     */
    BballSafetyRule getSafetyRule(Long ruleId);

    /**
     * 根据关节名称查询安全规则
     *
     * @param jointName 关节名称
     * @return 安全规则列表
     */
    List<BballSafetyRule> getSafetyRulesByJoint(String jointName);

    /**
     * 根据动作类型查询安全规则
     *
     * @param actionType 动作类型
     * @return 安全规则列表
     */
    List<BballSafetyRule> getSafetyRulesByAction(String actionType);
}
