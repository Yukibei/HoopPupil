package hoop.ballshow.web.controller.payment;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.exception.PaymentException;
import hoop.ballshow.payment.service.IOrderService;

/**
 * 订单Controller
 *
 * @author yuki
 */
@RestController
@RequestMapping("/payment/order")
public class OrderController extends BaseController
{
    @Autowired
    private IOrderService orderService;

    /** 创建订单 */
    @PreAuthorize("@ss.hasPermi('payment:order:add')")
    @Log(title = "创建订单", businessType = BusinessType.INSERT)
    @RateLimiter(time = 1, count = 2)
    @PostMapping("/create")
    public AjaxResult create(@RequestBody BballOrder order)
    {
        Long userId = SecurityUtils.getUserId();
        try {
            BballOrder created = orderService.createOrder(
                userId, order.getOrderType(), order.getProductCode(),
                order.getProductName(), order.getAmount(), order.getPayChannel()
            );
            return success(created);
        } catch (PaymentException e) {
            return error(e.getMessage());
        }
    }

    /** 查询订单详情 */
    @PreAuthorize("@ss.hasPermi('payment:order:query')")
    @GetMapping("/{orderNo}")
    public AjaxResult getInfo(@PathVariable String orderNo)
    {
        BballOrder order = orderService.getByOrderNo(orderNo);
        if (order == null) { return error("订单不存在"); }
        return success(order);
    }

    /** 我的订单列表（分页） */
    @PreAuthorize("@ss.hasPermi('payment:order:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballOrder query)
    {
        query.setUserId(SecurityUtils.getUserId());
        startPage();
        List<BballOrder> list = orderService.listByUser(query);
        return getDataTable(list);
    }

    /** 关闭订单 */
    @PreAuthorize("@ss.hasPermi('payment:order:edit')")
    @Log(title = "关闭订单", businessType = BusinessType.UPDATE)
    @PostMapping("/close/{orderNo}")
    public AjaxResult close(@PathVariable String orderNo)
    {
        try {
            orderService.closeOrder(orderNo, SecurityUtils.getUserId());
            return success("订单已关闭");
        } catch (PaymentException e) {
            return error(e.getMessage());
        }
    }
}
