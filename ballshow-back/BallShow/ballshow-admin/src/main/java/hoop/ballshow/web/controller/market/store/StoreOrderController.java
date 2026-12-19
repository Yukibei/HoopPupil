package hoop.ballshow.web.controller.market.store;

import hoop.ballshow.common.annotation.IdempotentToken;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.enums.LimitType;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.market.store.StoreCatalog;
import hoop.ballshow.market.store.StoreOrderRequest;
import hoop.ballshow.market.store.StoreOrderService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import javax.validation.Valid;

@RestController
@RequestMapping("/market/store")
public class StoreOrderController extends BaseController {
    private final StoreCatalog catalog;
    private final StoreOrderService orders;

    public StoreOrderController(StoreCatalog catalog, StoreOrderService orders) {
        this.catalog = catalog;
        this.orders = orders;
    }

    @PreAuthorize("@ss.hasPermi('market:shoe:list')")
    @GetMapping("/catalog")
    public AjaxResult catalog() { return success(catalog.list()); }

    @PreAuthorize("@ss.hasPermi('market:trade:add')")
    @IdempotentToken
    @RateLimiter(count = 3, time = 10, limitType = LimitType.USER)
    @Log(title = "商城商品下单", businessType = BusinessType.INSERT,
         isSaveRequestData = false, isSaveResponseData = false)
    @PostMapping("/orders")
    public AjaxResult create(@Valid @RequestBody StoreOrderRequest request) {
        return success(orders.create(SecurityUtils.getUserId(), request));
    }

    @PreAuthorize("@ss.hasPermi('market:trade:list')")
    @GetMapping("/orders")
    public TableDataInfo list(@RequestParam(required = false) Integer status) {
        startPage();
        return getDataTable(orders.list(SecurityUtils.getUserId(), status));
    }

    @PreAuthorize("@ss.hasPermi('market:trade:list')")
    @GetMapping("/orders/{orderNo}")
    public AjaxResult get(@PathVariable String orderNo) {
        return success(orders.get(SecurityUtils.getUserId(), orderNo));
    }

    @PreAuthorize("@ss.hasPermi('market:trade:add')")
    @RateLimiter(count = 3, time = 10, limitType = LimitType.USER)
    @Log(title = "商城模拟支付", businessType = BusinessType.UPDATE,
         isSaveRequestData = false, isSaveResponseData = false)
    @PostMapping("/orders/{orderNo}/pay")
    public AjaxResult pay(@PathVariable String orderNo) {
        return success(orders.pay(SecurityUtils.getUserId(), orderNo));
    }

    @PreAuthorize("@ss.hasPermi('market:trade:add')")
    @PostMapping("/orders/{orderNo}/close")
    public AjaxResult close(@PathVariable String orderNo) {
        orders.close(SecurityUtils.getUserId(), orderNo);
        return success();
    }
}
