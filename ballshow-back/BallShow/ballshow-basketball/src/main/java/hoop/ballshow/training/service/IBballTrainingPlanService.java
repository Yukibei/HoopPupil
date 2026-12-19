package hoop.ballshow.training.service;

import java.util.List;
import hoop.ballshow.training.vo.PlanDayDetailVO;
import hoop.ballshow.training.vo.PlanProgressVO;
import hoop.ballshow.training.vo.PlanTemplateVO;

/**
 * 训练计划Service接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface IBballTrainingPlanService
{
    /**
     * 查询计划模板列表（附带用户进度信息）
     *
     * @param category 分类(可选)
     * @param userId   用户ID
     * @return 计划模板列表
     */
    List<PlanTemplateVO> listTemplates(String category, Long userId);

    /**
     * 查询计划模板详情（附带用户进度信息）
     *
     * @param templateId 模板ID
     * @param userId     用户ID
     * @return 计划模板详情
     */
    PlanTemplateVO getTemplate(Long templateId, Long userId);

    /**
     * 加入计划
     *
     * @param userId     用户ID
     * @param templateId 模板ID
     * @return 计划进度VO
     */
    PlanProgressVO joinPlan(Long userId, Long templateId);

    /**
     * 查看我的计划进度
     *
     * @param userId     用户ID
     * @param templateId 模板ID
     * @return 计划进度VO
     */
    PlanProgressVO getMyPlan(Long userId, Long templateId);

    /**
     * 我的进行中计划列表
     *
     * @param userId 用户ID
     * @return 进行中计划列表
     */
    List<PlanProgressVO> getMyActivePlans(Long userId);

    /**
     * 获取今日训练任务
     *
     * @param userId     用户ID
     * @param templateId 模板ID
     * @return 今日训练详情VO
     */
    PlanDayDetailVO getTodayDrills(Long userId, Long templateId);

    /**
     * 标记某项训练完成
     *
     * @param userId     用户ID
     * @param templateId 模板ID
     * @param day        第几天
     * @param mode       训练模式
     * @param recordId   关联训练记录ID
     * @return 影响行数
     */
    int completeDrill(Long userId, Long templateId, int day, String mode, Long recordId);

    /**
     * 暂停计划
     *
     * @param userId     用户ID
     * @param templateId 模板ID
     * @return 影响行数
     */
    int pausePlan(Long userId, Long templateId);

    /**
     * 放弃计划
     *
     * @param userId     用户ID
     * @param templateId 模板ID
     * @return 影响行数
     */
    int abandonPlan(Long userId, Long templateId);
}
