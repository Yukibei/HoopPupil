package hoop.ballshow.web.controller.market;

import java.util.Map;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import hoop.ballshow.common.annotation.IdempotentToken;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.enums.LimitType;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.uuid.IdUtils;
import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.service.IBballShoeService;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.system.service.ISysUserService;

/**
 * 球鞋交易市场Controller
 *
 * @author ballshow
 * @date 2026-03-10
 */
@RestController
@RequestMapping("/market/shoe")
public class BballShoeController extends BaseController
{
    @Autowired
    private IBballShoeService bballShoeService;

    @Autowired
    private ISysUserService sysUserService;

    /**
     * 查询球鞋商品列表
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:list')")
    @RateLimiter(count = 1000, time = 60, limitType = LimitType.GLOBAL)
    @GetMapping("/list")
    public TableDataInfo list(BballShoe bballShoe)
    {
        startPage();
        List<BballShoe> list = bballShoeService.selectBballShoeList(bballShoe);
        return getDataTable(list);
    }

    /**
     * 获取下单幂等令牌
     */
    @PreAuthorize("@ss.hasPermi('market:trade:add')")
    @GetMapping("/trade/token")
    public AjaxResult getTradeToken()
    {
        AjaxResult ajax = AjaxResult.success();
        ajax.put("token", IdUtils.fastSimpleUUID());
        return ajax;
    }

    /**
     * 查询真实成交价格趋势
     */
    @PreAuthorize("@ss.hasPermi('market:trade:list')")
    @GetMapping("/trade/trend")
    public AjaxResult tradeTrend(Long shoeId, String brand,
                                 @RequestParam(value = "days", defaultValue = "30") Integer days)
    {
        return success(bballShoeService.selectShoePriceTrend(shoeId, brand, days == null ? 30 : days));
    }

    /**
     * 获取球鞋商品详情
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:query')")
    @GetMapping(value = "/{shoeId}")
    public AjaxResult getInfo(@PathVariable("shoeId") Long shoeId)
    {
        return success(bballShoeService.selectBballShoeByShoeId(shoeId));
    }

    /**
     * 发布球鞋商品
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:add')")
    @Log(title = "球鞋商品", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballShoe bballShoe)
    {
        return toAjax(bballShoeService.insertBballShoe(bballShoe));
    }

    /**
     * 编辑球鞋商品
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:edit')")
    @Log(title = "球鞋商品", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballShoe bballShoe)
    {
        return toAjax(bballShoeService.updateBballShoe(bballShoe));
    }

    /**
     * 删除球鞋商品
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:remove')")
    @Log(title = "球鞋商品", businessType = BusinessType.DELETE)
    @DeleteMapping("/{shoeIds}")
    public AjaxResult remove(@PathVariable Long[] shoeIds)
    {
        return toAjax(bballShoeService.deleteBballShoeByShoeIds(shoeIds));
    }

    /**
     * 发起交易(购买球鞋)
     */
    @PreAuthorize("@ss.hasPermi('market:trade:add')")
    @Log(title = "球鞋交易", businessType = BusinessType.INSERT)
    @RateLimiter(count = 3, time = 10, limitType = LimitType.USER)
    @IdempotentToken
    @PostMapping("/trade")
    public AjaxResult createTrade(@RequestBody BballShoeTrade trade)
    {
        int rows = bballShoeService.createTrade(trade);
        return rows > 0 ? success(trade) : error("创建交易失败");
    }

    /**
     * 查询我的交易列表
     */
    @PreAuthorize("@ss.hasPermi('market:trade:list')")
    @GetMapping("/trade/list")
    public TableDataInfo tradeList()
    {
        startPage();
        List<BballShoeTrade> list = bballShoeService.selectMyTradeList(SecurityUtils.getUserId());
        return getDataTable(list);
    }

    /**
     * 交易状态流转
     */
    @PreAuthorize("@ss.hasPermi('market:trade:edit')")
    @Log(title = "交易状态", businessType = BusinessType.UPDATE)
    @PutMapping("/trade/status")
    public AjaxResult updateTradeStatus(@RequestBody Map<String, Object> params)
    {
        Long tradeId = Long.valueOf(params.get("tradeId").toString());
        String action = params.get("action").toString();
        String shipNo = params.get("shipNo") == null ? null : params.get("shipNo").toString();
        return toAjax(bballShoeService.updateTradeStatus(tradeId, action, shipNo));
    }

    /**
     * 上架/下架球鞋
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:edit')")
    @Log(title = "球鞋上下架", businessType = BusinessType.UPDATE)
    @PutMapping("/status/{shoeId}")
    public AjaxResult toggleStatus(@PathVariable Long shoeId, @RequestBody Map<String, String> params)
    {
        return toAjax(bballShoeService.toggleShoeStatus(shoeId, params.get("status")));
    }

    /**
     * 获取卖家信息(合并用户信息和在售数量)
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:query')")
    @GetMapping("/seller/{sellerId}")
    public AjaxResult getSellerInfo(@PathVariable Long sellerId)
    {
        Map<String, Object> info = bballShoeService.selectSellerInfo(sellerId);
        SysUser user = sysUserService.selectUserById(sellerId);
        if (user != null)
        {
            info.put("userId", user.getUserId());
            info.put("nickName", user.getNickName());
            info.put("avatar", user.getAvatar());
        }
        return success(info);
    }
}
