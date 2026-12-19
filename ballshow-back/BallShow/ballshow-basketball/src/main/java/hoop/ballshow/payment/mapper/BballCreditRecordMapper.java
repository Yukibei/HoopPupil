package hoop.ballshow.payment.mapper;

import java.util.List;
import hoop.ballshow.payment.domain.BballCreditRecord;
import org.apache.ibatis.annotations.Param;

/**
 * 积分流水Mapper接口
 *
 * @author yuki
 */
public interface BballCreditRecordMapper
{
    int insertRecord(BballCreditRecord record);

    List<BballCreditRecord> selectByUserId(Long userId);

    /** 幂等校验：按业务类型+业务ID+变动类型查询是否已存在 */
    int countByBiz(@Param("bizType") String bizType, @Param("bizId") String bizId, @Param("changeType") String changeType);
}
