package hoop.ballshow.training.mapper;

import java.util.List;
import hoop.ballshow.training.domain.BballTrainingShotDetail;
import org.apache.ibatis.annotations.Param;

/**
 * 训练投篮明细Mapper接口
 *
 * @author ballshow
 * @date 2026-04-08
 */
public interface BballTrainingShotDetailMapper
{
    /**
     * 批量插入投篮明细
     *
     * @param list 投篮明细列表
     * @return 影响行数
     */
    int batchInsert(@Param("list") List<BballTrainingShotDetail> list);

    /**
     * 根据训练记录ID查询投篮明细
     *
     * @param recordId 训练记录ID
     * @return 投篮明细列表
     */
    List<BballTrainingShotDetail> selectByRecordId(@Param("recordId") Long recordId);

    /**
     * 根据训练记录ID删除投篮明细
     *
     * @param recordId 训练记录ID
     * @return 影响行数
     */
    int deleteByRecordId(@Param("recordId") Long recordId);
}
