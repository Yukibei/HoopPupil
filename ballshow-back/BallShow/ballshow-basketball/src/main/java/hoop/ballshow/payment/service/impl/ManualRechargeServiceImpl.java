package hoop.ballshow.payment.service.impl;

import hoop.ballshow.payment.domain.BballRecharge;
import hoop.ballshow.payment.domain.BballRechargeConfig;
import hoop.ballshow.payment.domain.BballPaymentQrcode;
import hoop.ballshow.payment.mapper.BballRechargeMapper;
import hoop.ballshow.payment.service.ICreditService;
import hoop.ballshow.payment.service.IManualRechargeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

/**
 * 手动充值服务实现
 *
 * @author ballshow
 */
@Service
public class ManualRechargeServiceImpl implements IManualRechargeService {

    private static final Logger log = LoggerFactory.getLogger(ManualRechargeServiceImpl.class);
    private static final String RECHARGE_PREFIX = "BSF";

    @Autowired
    private BballRechargeMapper rechargeMapper;

    @Autowired
    private ICreditService creditService;

    /**
     * 备注码生成器（线程安全）
     */
    private final AtomicLong remarkCodeSeq = new AtomicLong(System.currentTimeMillis() % 100000000);

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> createRecharge(Long userId, Long configId) {
        // 1. 获取充值配置
        List<BballRechargeConfig> configs = rechargeMapper.selectActiveConfig();
        BballRechargeConfig config = configs.stream()
                .filter(c -> c.getConfigId().equals(configId))
                .findFirst()
                .orElse(null);

        if (config == null) {
            throw new RuntimeException("无效的充值档位");
        }

        // 2. 生成备注码
        String remarkCode = generateRemarkCode();

        // 3. 创建充值记录
        BballRecharge recharge = new BballRecharge();
        recharge.setRechargeNo(RECHARGE_PREFIX + remarkCode);
        recharge.setUserId(userId);
        recharge.setAmount(config.getAmount());
        recharge.setCredits(config.getActualCredits());
        recharge.setRemarkCode(remarkCode);
        recharge.setStatus(BballRecharge.STATUS_PENDING);

        rechargeMapper.insert(recharge);

        // 4. 返回充值信息
        Map<String, Object> result = new HashMap<>();
        result.put("rechargeId", recharge.getRechargeId());
        result.put("rechargeNo", recharge.getRechargeNo());
        result.put("remarkCode", remarkCode);
        result.put("amount", config.getAmount());
        result.put("credits", config.getActualCredits());
        result.put("qrcodeList", rechargeMapper.selectActiveQrcode());

        log.info("用户{}创建充值申请，金额{}元，备注码{}", userId, config.getAmount(), remarkCode);
        return result;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void confirmTransfer(Long rechargeId, String screenshot, String transferTime, String payChannel) {
        BballRecharge recharge = rechargeMapper.selectById(rechargeId);
        if (recharge == null) {
            throw new RuntimeException("充值记录不存在");
        }

        if (recharge.getStatus() != BballRecharge.STATUS_PENDING) {
            throw new RuntimeException("该充值申请已处理");
        }

        // 更新凭证信息
        recharge.setScreenshot(screenshot);
        recharge.setPayChannel(payChannel);

        try {
            SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
            recharge.setTransferTime(sdf.parse(transferTime));
        } catch (Exception e) {
            recharge.setTransferTime(new Date());
        }

        rechargeMapper.updateStatus(recharge);

        log.info("用户{}确认转账，充值ID{}，金额{}元", recharge.getUserId(), rechargeId, recharge.getAmount());
    }

    @Override
    public Map<String, Object> getPaymentInfo(Long userId, Integer amount) {
        Map<String, Object> result = new HashMap<>();

        // 获取收款码
        List<BballPaymentQrcode> qrcodes = rechargeMapper.selectActiveQrcode();
        if (qrcodes.isEmpty()) {
            throw new RuntimeException("暂无可用收款码，请联系管理员");
        }

        // 如果指定了金额，查找对应的充值配置
        BballRechargeConfig config = null;
        if (amount != null) {
            config = rechargeMapper.selectConfigByAmount(amount);
        }

        result.put("qrcodeList", qrcodes);
        result.put("defaultQrcode", qrcodes.get(0));
        result.put("config", config);

        return result;
    }

    @Override
    public List<BballRechargeConfig> getRechargeConfig() {
        return rechargeMapper.selectActiveConfig();
    }

    @Override
    public List<BballRecharge> getUserRecharges(Long userId) {
        return rechargeMapper.selectByUserId(userId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void approveRecharge(Long rechargeId, Long auditorId) {
        BballRecharge recharge = rechargeMapper.selectById(rechargeId);
        if (recharge == null) {
            throw new RuntimeException("充值记录不存在");
        }

        if (recharge.getStatus() != BballRecharge.STATUS_PENDING) {
            throw new RuntimeException("该充值申请已处理");
        }

        // 1. 积分到账
        creditService.charge(recharge.getUserId(), recharge.getCredits(),
                "manual_recharge", recharge.getRechargeNo(), "手动充值");

        // 2. 更新状态
        recharge.setStatus(BballRecharge.STATUS_APPROVED);
        recharge.setAuditorId(auditorId);
        recharge.setAuditTime(new Date());
        rechargeMapper.updateStatus(recharge);

        log.info("管理员{}审核通过充值申请{}，用户{}获得{}积分", auditorId, rechargeId,
                recharge.getUserId(), recharge.getCredits());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void rejectRecharge(Long rechargeId, Long auditorId, String reason) {
        BballRecharge recharge = rechargeMapper.selectById(rechargeId);
        if (recharge == null) {
            throw new RuntimeException("充值记录不存在");
        }

        if (recharge.getStatus() != BballRecharge.STATUS_PENDING) {
            throw new RuntimeException("该充值申请已处理");
        }

        recharge.setStatus(BballRecharge.STATUS_REJECTED);
        recharge.setRejectReason(reason);
        recharge.setAuditorId(auditorId);
        recharge.setAuditTime(new Date());
        rechargeMapper.updateStatus(recharge);

        log.info("管理员{}拒绝充值申请{}，原因: {}", auditorId, rechargeId, reason);
    }

    @Override
    public List<BballRecharge> getPendingRecharges() {
        return rechargeMapper.selectPendingList();
    }

    @Override
    public BballRecharge getRechargeDetail(Long rechargeId) {
        return rechargeMapper.selectById(rechargeId);
    }

    @Override
    public void addPaymentQrcode(BballPaymentQrcode qrcode) {
        // 如果设为默认，先清除其他默认
        if (qrcode.getIsDefault() != null && qrcode.getIsDefault() == 1) {
            clearDefaultQrcode(qrcode.getQrcodeType());
        }
        rechargeMapper.insertQrcode(qrcode);
        log.info("新增收款码: {} - {}", qrcode.getQrcodeType(), qrcode.getQrcodeName());
    }

    @Override
    public void updatePaymentQrcode(BballPaymentQrcode qrcode) {
        // 如果设为默认，先清除其他默认
        if (qrcode.getIsDefault() != null && qrcode.getIsDefault() == 1) {
            clearDefaultQrcode(qrcode.getQrcodeType());
        }
        rechargeMapper.updateQrcode(qrcode);
        log.info("更新收款码: {} - {}", qrcode.getQrcodeType(), qrcode.getQrcodeName());
    }

    @Override
    public void deletePaymentQrcode(Long qrcodeId) {
        rechargeMapper.deleteQrcode(qrcodeId);
        log.info("删除收款码: {}", qrcodeId);
    }

    @Override
    public List<BballPaymentQrcode> getPaymentQrcodes() {
        return rechargeMapper.selectActiveQrcode();
    }

    @Override
    public Map<String, Object> getRechargeStatistics() {
        List<BballRecharge> pending = rechargeMapper.selectPendingList();

        Map<String, Object> stats = new HashMap<>();
        stats.put("pendingCount", pending.size());
        stats.put("pendingAmount", pending.stream().mapToInt(BballRecharge::getAmount).sum());

        return stats;
    }

    /**
     * 生成备注码（8位数字）
     */
    private String generateRemarkCode() {
        long seq = remarkCodeSeq.incrementAndGet() % 100000000;
        return String.format("%08d", seq);
    }

    /**
     * 清除同类型默认收款码
     */
    private void clearDefaultQrcode(String qrcodeType) {
        List<BballPaymentQrcode> qrcodes = rechargeMapper.selectActiveQrcode();
        for (BballPaymentQrcode qr : qrcodes) {
            if (qr.getQrcodeType().equals(qrcodeType) && qr.getIsDefault() == 1) {
                qr.setIsDefault(0);
                rechargeMapper.updateQrcode(qr);
            }
        }
    }
}
