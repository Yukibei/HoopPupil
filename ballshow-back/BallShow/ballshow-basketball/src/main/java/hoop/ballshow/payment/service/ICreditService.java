package hoop.ballshow.payment.service;

import hoop.ballshow.payment.domain.BballCreditAccount;

/**
 * 积分服务接口
 *
 * @author ballshow
 */
public interface ICreditService {

    /**
     * 获取用户积分余额
     */
    BballCreditAccount getAccountByUserId(Long userId);

    /**
     * 充值积分
     */
    void charge(Long userId, Integer amount, String bizType, String bizId, String remark);

    /**
     * 消费积分（带幂等校验）
     * @return 是否成功
     */
    boolean consume(Long userId, Integer amount, String bizType, String bizId, String remark);

    /**
     * 赠送积分
     */
    void gift(Long userId, Integer amount, String remark);

    /**
     * 退款积分
     */
    void refund(Long userId, Integer amount, String bizType, String bizId, String remark);
}
