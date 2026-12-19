package hoop.ballshow.payment.service;

import hoop.ballshow.payment.domain.BballRecharge;
import hoop.ballshow.payment.domain.BballRechargeConfig;
import hoop.ballshow.payment.domain.BballPaymentQrcode;

import java.util.List;
import java.util.Map;

/**
 * 手动充值服务接口
 *
 * @author ballshow
 */
public interface IManualRechargeService {

    /**
     * 创建充值申请
     * @param userId 用户ID
     * @param configId 充值档位ID
     * @return 充值信息（含备注码）
     */
    Map<String, Object> createRecharge(Long userId, Long configId);

    /**
     * 用户确认已转账（上传凭证）
     */
    void confirmTransfer(Long rechargeId, String screenshot, String transferTime, String payChannel);

    /**
     * 获取用户收款码信息
     */
    Map<String, Object> getPaymentInfo(Long userId, Integer amount);

    /**
     * 获取充值配置列表
     */
    List<BballRechargeConfig> getRechargeConfig();

    /**
     * 获取用户充值记录
     */
    List<BballRecharge> getUserRecharges(Long userId);

    /**
     * 管理员审核通过
     */
    void approveRecharge(Long rechargeId, Long auditorId);

    /**
     * 管理员审核拒绝
     */
    void rejectRecharge(Long rechargeId, Long auditorId, String reason);

    /**
     * 获取待审核列表（管理员）
     */
    List<BballRecharge> getPendingRecharges();

    /**
     * 获取充值详情
     */
    BballRecharge getRechargeDetail(Long rechargeId);

    /**
     * 管理员-新增收款码
     */
    void addPaymentQrcode(BballPaymentQrcode qrcode);

    /**
     * 管理员-更新收款码
     */
    void updatePaymentQrcode(BballPaymentQrcode qrcode);

    /**
     * 管理员-删除收款码
     */
    void deletePaymentQrcode(Long qrcodeId);

    /**
     * 管理员-获取收款码列表
     */
    List<BballPaymentQrcode> getPaymentQrcodes();

    /**
     * 管理员-获取充值统计
     */
    Map<String, Object> getRechargeStatistics();
}
