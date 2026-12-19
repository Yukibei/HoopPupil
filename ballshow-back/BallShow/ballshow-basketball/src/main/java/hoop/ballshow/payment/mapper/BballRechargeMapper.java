package hoop.ballshow.payment.mapper;

import hoop.ballshow.payment.domain.BballRecharge;
import hoop.ballshow.payment.domain.BballRechargeConfig;
import hoop.ballshow.payment.domain.BballPaymentQrcode;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 充值相关 Mapper
 *
 * @author ballshow
 */
public interface BballRechargeMapper {

    // ========== 充值申请 ==========

    int insert(BballRecharge recharge);

    BballRecharge selectById(@Param("rechargeId") Long rechargeId);

    BballRecharge selectByRemarkCode(@Param("remarkCode") String remarkCode);

    BballRecharge selectByRechargeNo(@Param("rechargeNo") String rechargeNo);

    List<BballRecharge> selectPendingList();

    List<BballRecharge> selectByUserId(@Param("userId") Long userId);

    int updateStatus(BballRecharge recharge);

    // ========== 充值配置 ==========

    List<BballRechargeConfig> selectActiveConfig();

    BballRechargeConfig selectConfigByAmount(@Param("amount") Integer amount);

    // ========== 收款码 ==========

    List<BballPaymentQrcode> selectActiveQrcode();

    BballPaymentQrcode selectDefaultQrcode(@Param("qrcodeType") String qrcodeType);

    int insertQrcode(BballPaymentQrcode qrcode);

    int updateQrcode(BballPaymentQrcode qrcode);

    int deleteQrcode(@Param("qrcodeId") Long qrcodeId);
}
