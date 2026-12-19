package hoop.ballshow.knowledge.service.impl;

import hoop.ballshow.knowledge.domain.BballActionStandard;
import hoop.ballshow.knowledge.domain.BballSafetyRule;
import hoop.ballshow.knowledge.mapper.BballActionStandardMapper;
import hoop.ballshow.knowledge.mapper.BballSafetyRuleMapper;
import hoop.ballshow.knowledge.service.IKnowledgeBaseService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.List;

/**
 * 动作标准与安全规则知识库Service实现
 *
 * @author ballshow
 * @date 2026-03-15
 */
@Service
public class KnowledgeBaseServiceImpl implements IKnowledgeBaseService
{
    private static final Logger log = LoggerFactory.getLogger(KnowledgeBaseServiceImpl.class);

    @Resource
    private BballActionStandardMapper actionStandardMapper;

    @Resource
    private BballSafetyRuleMapper safetyRuleMapper;

    @Override
    public List<BballActionStandard> listActionStandards()
    {
        return actionStandardMapper.selectList(new BballActionStandard());
    }

    @Override
    public BballActionStandard getActionStandard(Long actionId)
    {
        return actionStandardMapper.selectById(actionId);
    }

    @Override
    public BballActionStandard getByActionType(String actionType)
    {
        return actionStandardMapper.selectByActionType(actionType);
    }

    @Override
    public List<BballSafetyRule> listSafetyRules()
    {
        return safetyRuleMapper.selectList(new BballSafetyRule());
    }

    @Override
    public BballSafetyRule getSafetyRule(Long ruleId)
    {
        return safetyRuleMapper.selectById(ruleId);
    }

    @Override
    public List<BballSafetyRule> getSafetyRulesByJoint(String jointName)
    {
        return safetyRuleMapper.selectByJointName(jointName);
    }

    @Override
    public List<BballSafetyRule> getSafetyRulesByAction(String actionType)
    {
        return safetyRuleMapper.selectByActionType(actionType);
    }
}
