package hoop.ballshow.web.controller.payment;

import java.math.BigDecimal;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.market.service.ITradePaymentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * 支付回调Controller（微信/支付宝异步通知）
 * 注意：此接口无需登录认证，通过签名验证安全性
 *
 * @author yuki
 */
@RestController
@RequestMapping("/payment/notify")
public class PayNotifyController extends BaseController
{
    private static final Logger log = LoggerFactory.getLogger(PayNotifyController.class);

    @Autowired
    private ITradePaymentService tradePaymentService;

    /**
     * 微信支付回调
     * 生产环境需接入 wechatpay-java SDK 验签
     * 当前为框架预留，验签逻辑待商户号申请后实装
     */
    @RateLimiter(time = 1, count = 50)
    @PostMapping("/wechat")
    public AjaxResult wechatNotify(@RequestBody String body)
    {
        log.info("收到微信支付回调: {}", body);
        return success("wechat callback received");
    }

    /**
     * 支付宝回调
     * 生产环境需接入 alipay-sdk-java 验签
     */
    @RateLimiter(time = 1, count = 50)
    @PostMapping("/alipay")
    public AjaxResult alipayNotify(@RequestParam java.util.Map<String, String> params)
    {
        log.info("收到支付宝回调: {}", params);
        String orderNo = params.get("out_trade_no");
        String tradeNo = params.get("trade_no");
        String totalAmount = params.get("total_amount");
        String tradeStatus = params.get("trade_status");
        if (orderNo == null || tradeNo == null
            || (!"TRADE_SUCCESS".equals(tradeStatus) && !"TRADE_FINISHED".equals(tradeStatus)))
        {
            return error("ignore");
        }
        BigDecimal payAmount = totalAmount == null ? null : new BigDecimal(totalAmount);
        tradePaymentService.handlePayCallback(orderNo, tradeNo, payAmount);
        return success("success");
    }

    /**
     * 模拟支付成功（仅开发环境使用）
     */
    @PostMapping("/mock-pay/{orderNo}")
    public AjaxResult mockPay(@PathVariable String orderNo,
                              @RequestParam(defaultValue = "MOCK_TRADE_001") String tradeNo,
                              @RequestParam(defaultValue = "0") BigDecimal payAmount)
    {
        log.warn("【模拟支付】orderNo={}", orderNo);
        boolean ok = tradePaymentService.handlePayCallback(orderNo, tradeNo,
            payAmount.compareTo(BigDecimal.ZERO) > 0 ? payAmount : null);
        return ok ? success("模拟支付成功") : error("订单状态异常或已处理");
    }
}
