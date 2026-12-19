package hoop.ballshow.payment.mapper;

import hoop.ballshow.payment.domain.BballCreditAccount;
import org.apache.ibatis.annotations.Param;

/**
 * 积分账户Mapper接口
 *
 * @author yuki
 */
public interface BballCreditAccountMapper
{
    BballCreditAccount selectByUserId(Long userId);

    int insertAccount(BballCreditAccount account);

    /** 乐观锁扣减积分（消费） */
    int decrementBalance(@Param("userId") Long userId, @Param("amount") Integer amount, @Param("version") Integer version);

    /** 乐观锁增加积分（充值/赠送/退款） */
    int incrementBalance(@Param("userId") Long userId, @Param("amount") Integer amount, @Param("version") Integer version);

    /** 乐观锁增加充值统计 */
    int incrementCharge(@Param("userId") Long userId, @Param("amount") Integer amount, @Param("version") Integer version);
}
