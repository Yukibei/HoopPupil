package hoop.ballshow.training.mapper;

import java.util.List;
import hoop.ballshow.training.domain.BballTrainingPlanTemplate;
import org.apache.ibatis.annotations.Param;

/**
 * 训练计划模板Mapper接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface BballTrainingPlanTemplateMapper
{
    /**
     * 查询计划模板详情
     *
     * @param templateId 模板ID
     * @return 计划模板
     */
    public BballTrainingPlanTemplate selectById(Long templateId);

    /**
     * 查询计划模板列表
     *
     * @param query 查询条件(支持 category/isSystem/status 筛选)
     * @return 计划模板集合
     */
    public List<BballTrainingPlanTemplate> selectList(BballTrainingPlanTemplate query);

    /**
     * 新增计划模板
     *
     * @param template 计划模板
     * @return 影响行数
     */
    public int insert(BballTrainingPlanTemplate template);

    /**
     * 更新计划模板
     *
     * @param template 计划模板
     * @return 影响行数
     */
    public int update(BballTrainingPlanTemplate template);

    /**
     * 批量逻辑删除计划模板
     *
     * @param templateIds 需要删除的模板ID数组
     * @return 影响行数
     */
    public int deleteByIds(Long[] templateIds);
}
