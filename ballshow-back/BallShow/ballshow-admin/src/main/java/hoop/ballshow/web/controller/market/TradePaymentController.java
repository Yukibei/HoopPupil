package hoop.ballshow.web.controller.market;

import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.market.domain.BballTradeRefund;
import hoop.ballshow.market.service.ITradePaymentService;
import hoop.ballshow.market.service.ITradeRefundService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/market/trade")
public class TradePaymentController extends BaseController
{
    @Autowired
    private ITradePaymentService tradePaymentService;

    @Autowired
    private ITradeRefundService tradeRefundService;

    @PreAuthorize("@ss.hasPermi('market:trade:add')")
    @Log(title = "交易支付", businessType = BusinessType.UPDATE)
    @PostMapping("/pay")
    public AjaxResult preparePayment(@RequestBody Map<String, Object> params)
    {
        Long tradeId = Long.valueOf(params.get("tradeId").toString());
        String payChannel = params.get("payChannel") == null ? "mock" : params.get("payChannel").toString();
        return success(tradePaymentService.preparePayment(tradeId, payChannel));
    }

    @PreAuthorize("@ss.hasPermi('market:trade:list')")
    @GetMapping("/pay/status")
    public AjaxResult queryPayStatus(@RequestParam("tradeId") Long tradeId)
    {
        return success(tradePaymentService.queryPayStatus(tradeId));
    }

    @PreAuthorize("@ss.hasPermi('market:trade:add')")
    @Log(title = "交易退款申请", businessType = BusinessType.INSERT)
    @PostMapping("/refund")
    public AjaxResult applyRefund(@RequestBody BballTradeRefund refund)
    {
        int rows = tradeRefundService.applyRefund(refund);
        return rows > 0 ? success(refund) : error("申请退款失败");
    }

    @PreAuthorize("@ss.hasPermi('market:trade:list')")
    @GetMapping("/refund/list")
    public TableDataInfo refundList(@RequestParam(value = "tradeId", required = false) Long tradeId)
    {
        startPage();
        List<BballTradeRefund> list = tradeRefundService.selectMyRefundList(SecurityUtils.getUserId(), tradeId);
        return getDataTable(list);
    }

    @PreAuthorize("@ss.hasPermi('market:trade:edit')")
    @Log(title = "交易退款审核", businessType = BusinessType.UPDATE)
    @PutMapping("/refund/audit")
    public AjaxResult auditRefund(@RequestBody Map<String, Object> params)
    {
        Long refundId = Long.valueOf(params.get("refundId").toString());
        String action = params.get("action").toString();
        String auditRemark = params.get("auditRemark") == null ? "" : params.get("auditRemark").toString();
        return toAjax(tradeRefundService.auditRefund(refundId, action, auditRemark));
    }
}
