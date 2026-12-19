package hoop.ballshow.payment.service.impl;

import hoop.ballshow.payment.domain.BballCreditAccount;
import hoop.ballshow.payment.domain.BballCreditRecord;
import hoop.ballshow.payment.exception.PaymentException;
import hoop.ballshow.payment.mapper.BballCreditAccountMapper;
import hoop.ballshow.payment.mapper.BballCreditRecordMapper;
import hoop.ballshow.payment.service.ICreditService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 积分服务实现 — 全部操作走乐观锁，杜绝并发丢失更新
 *
 * @author yuki
 */
@Service
public class CreditServiceImpl implements ICreditService
{
    private static final Logger log = LoggerFactory.getLogger(CreditServiceImpl.class);

    @Autowired
    private BballCreditAccountMapper accountMapper;

    @Autowired
    private BballCreditRecordMapper recordMapper;

    @Override
    public BballCreditAccount getAccountByUserId(Long userId)
    {
        return accountMapper.selectByUserId(userId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void charge(Long userId, Integer amount, String bizType, String bizId, String remark)
    {
        BballCreditAccount account = getOrCreateAccount(userId);
        int rows = accountMapper.incrementCharge(userId, amount, account.getVersion());
        if (rows == 0) {
            throw PaymentException.optimisticLockFail();
        }
        int balanceAfter = account.getBalance() + amount;
        recordChange(userId, BballCreditRecord.TYPE_CHARGE, amount, balanceAfter, bizType, bizId, remark);
        log.info("用户{}充值积分{}，余额{}", userId, amount, balanceAfter);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean consume(Long userId, Integer amount, String bizType, String bizId, String remark)
    {
        // 幂等校验
        if (bizId != null && !bizId.isEmpty()) {
            int existCount = recordMapper.countByBiz(bizType, bizId, BballCreditRecord.TYPE_CONSUME);
            if (existCount > 0) {
                log.warn("业务{}:{}已处理，跳过", bizType, bizId);
                return false;
            }
        }
        BballCreditAccount account = accountMapper.selectByUserId(userId);
        if (account == null || account.getBalance() < amount) {
            int bal = account != null ? account.getBalance() : 0;
            throw PaymentException.insufficientCredit(bal, amount);
        }
        int rows = accountMapper.decrementBalance(userId, amount, account.getVersion());
        if (rows == 0) {
            throw PaymentException.optimisticLockFail();
        }
        int balanceAfter = account.getBalance() - amount;
        recordChange(userId, BballCreditRecord.TYPE_CONSUME, -amount, balanceAfter, bizType, bizId, remark);
        log.info("用户{}消耗积分{}，余额{}", userId, amount, balanceAfter);
        return true;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void gift(Long userId, Integer amount, String remark)
    {
        BballCreditAccount account = getOrCreateAccount(userId);
        int rows = accountMapper.incrementBalance(userId, amount, account.getVersion());
        if (rows == 0) {
            throw PaymentException.optimisticLockFail();
        }
        int balanceAfter = account.getBalance() + amount;
        recordChange(userId, BballCreditRecord.TYPE_GIFT, amount, balanceAfter, null, null, remark);
        log.info("用户{}获赠积分{}，余额{}", userId, amount, balanceAfter);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void refund(Long userId, Integer amount, String bizType, String bizId, String remark)
    {
        BballCreditAccount account = getOrCreateAccount(userId);
        int rows = accountMapper.incrementBalance(userId, amount, account.getVersion());
        if (rows == 0) {
            throw PaymentException.optimisticLockFail();
        }
        int balanceAfter = account.getBalance() + amount;
        recordChange(userId, BballCreditRecord.TYPE_REFUND, amount, balanceAfter, bizType, bizId, remark);
        log.info("用户{}退还积分{}，余额{}", userId, amount, balanceAfter);
    }

    /** 获取或创建账户 */
    private BballCreditAccount getOrCreateAccount(Long userId)
    {
        BballCreditAccount account = accountMapper.selectByUserId(userId);
        if (account == null) {
            account = new BballCreditAccount();
            account.setUserId(userId);
            account.setBalance(0);
            account.setTotalCharge(0);
            account.setTotalUsed(0);
            account.setVersion(0);
            accountMapper.insertAccount(account);
            log.info("创建用户{}积分账户", userId);
        }
        return account;
    }

    /** 记录积分变动流水 */
    private void recordChange(Long userId, String changeType, Integer changeAmount,
                              Integer balanceAfter, String bizType, String bizId, String remark)
    {
        BballCreditRecord record = new BballCreditRecord();
        record.setUserId(userId);
        record.setChangeType(changeType);
        record.setChangeAmount(changeAmount);
        record.setBalanceAfter(balanceAfter);
        record.setBizType(bizType);
        record.setBizId(bizId);
        record.setRemark(remark);
        recordMapper.insertRecord(record);
    }
}
