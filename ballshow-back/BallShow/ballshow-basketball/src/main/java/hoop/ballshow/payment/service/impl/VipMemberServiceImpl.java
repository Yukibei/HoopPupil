package hoop.ballshow.payment.service.impl;

import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.service.IOrderService;
import hoop.ballshow.payment.service.IVipMemberService;
import hoop.ballshow.system.service.ISysUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class VipMemberServiceImpl implements IVipMemberService
{
    private static final String MOCK_CHANNEL = "mock";

    private static final List<PlanSpec> PLAN_SPECS = Arrays.asList(
        new PlanSpec("month", "月卡会员", "解锁会员标识与会员中心能力", 1, 30, new BigDecimal("29.90"), "热门入门"),
        new PlanSpec("quarter", "季卡会员", "适合长期训练和商城常购用户", 2, 90, new BigDecimal("79.90"), "性价比最高"),
        new PlanSpec("year", "年卡会员", "全年连续会员身份，适合重度用户", 3, 365, new BigDecimal("299.00"), "年度方案")
    );

    @Autowired
    private ISysUserService userService;

    @Autowired
    private IOrderService orderService;

    @Override
    public Map<String, Object> getVipStatus(Long userId)
    {
        return buildVipStatus(loadUser(userId));
    }

    @Override
    public List<Map<String, Object>> listPlans()
    {
        List<Map<String, Object>> plans = new ArrayList<Map<String, Object>>(PLAN_SPECS.size());
        for (PlanSpec spec : PLAN_SPECS)
        {
            Map<String, Object> item = new LinkedHashMap<String, Object>();
            item.put("code", spec.code);
            item.put("title", spec.title);
            item.put("description", spec.description);
            item.put("vipLevel", spec.vipLevel);
            item.put("durationDays", spec.durationDays);
            item.put("price", spec.price);
            item.put("badge", spec.badge);
            plans.add(item);
        }
        return plans;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> subscribe(Long userId, String planCode, String payChannel)
    {
        PlanSpec plan = resolvePlan(planCode);
        String channel = normalizeChannel(payChannel);
        BballOrder order = orderService.createOrder(
            userId,
            BballOrder.TYPE_SUBSCRIBE,
            plan.code,
            plan.title,
            plan.price,
            channel
        );

        Map<String, Object> result = new HashMap<String, Object>();
        result.put("orderNo", order.getOrderNo());
        result.put("payChannel", channel);
        result.put("planCode", plan.code);
        result.put("planTitle", plan.title);
        result.put("amount", order.getAmount());

        if (!MOCK_CHANNEL.equals(channel))
        {
            result.put("paid", false);
            result.put("message", "当前会员仅支持沙箱模拟开通，请使用 mock 支付");
            result.put("status", getVipStatus(userId));
            return result;
        }

        boolean paid = orderService.handlePaySuccess(
            order.getOrderNo(),
            "VIP_MOCK_" + System.currentTimeMillis(),
            order.getAmount()
        );
        if (!paid)
        {
            throw new ServiceException("会员模拟支付失败，请稍后重试");
        }

        Map<String, Object> status = activateVip(userId, plan);
        result.put("paid", true);
        result.put("message", "会员已通过沙箱支付开通");
        result.put("status", status);
        return result;
    }

    private Map<String, Object> activateVip(Long userId, PlanSpec plan)
    {
        SysUser user = loadUser(userId);
        Date now = DateUtils.getNowDate();
        Date currentExpire = user.getVipExpireTime();
        Date baseDate = currentExpire != null && currentExpire.after(now) ? currentExpire : now;
        Date nextExpire = DateUtils.addDays(baseDate, plan.durationDays);

        SysUser update = new SysUser();
        update.setUserId(userId);
        update.setVipLevel(plan.vipLevel);
        update.setVipExpireTime(nextExpire);
        update.setUpdateBy("vip-member-service");
        update.setUpdateTime(now);
        userService.updateUserProfile(update);

        user.setVipLevel(plan.vipLevel);
        user.setVipExpireTime(nextExpire);
        return buildVipStatus(user);
    }

    private Map<String, Object> buildVipStatus(SysUser user)
    {
        Date now = DateUtils.getNowDate();
        Integer vipLevel = user.getVipLevel() == null ? 0 : user.getVipLevel();
        Date vipExpireTime = user.getVipExpireTime();
        if (vipLevel > 0 && vipExpireTime != null && vipExpireTime.before(now))
        {
            vipLevel = 0;
            vipExpireTime = null;
        }

        Integer isSeniorUser = user.getIsSeniorUser() == null ? 0 : user.getIsSeniorUser();
        Date seniorUserExpireTime = user.getSeniorUserExpireTime();
        if (isSeniorUser == 1 && seniorUserExpireTime != null && seniorUserExpireTime.before(now))
        {
            isSeniorUser = 0;
            seniorUserExpireTime = null;
        }

        Map<String, Object> result = new HashMap<String, Object>();
        result.put("vipLevel", vipLevel);
        result.put("vipTitle", resolveVipTitle(vipLevel));
        result.put("vipExpireTime", vipExpireTime != null ? DateUtils.dateTime(vipExpireTime) : null);
        result.put("isVipActive", vipLevel > 0 && vipExpireTime != null);
        result.put("isSeniorUser", isSeniorUser == 1);
        result.put("seniorUserExpireTime", seniorUserExpireTime != null ? DateUtils.dateTime(seniorUserExpireTime) : null);
        return result;
    }

    private SysUser loadUser(Long userId)
    {
        SysUser user = userService.selectUserById(userId);
        if (user == null)
        {
            throw new ServiceException("用户不存在");
        }
        return user;
    }

    private PlanSpec resolvePlan(String planCode)
    {
        for (PlanSpec spec : PLAN_SPECS)
        {
            if (spec.code.equalsIgnoreCase(planCode))
            {
                return spec;
            }
        }
        throw new ServiceException("会员套餐不存在");
    }

    private String normalizeChannel(String payChannel)
    {
        if (payChannel == null || payChannel.trim().isEmpty())
        {
            return MOCK_CHANNEL;
        }
        return payChannel.trim().toLowerCase();
    }

    private String resolveVipTitle(Integer vipLevel)
    {
        if (vipLevel == null || vipLevel <= 0)
        {
            return "普通用户";
        }
        switch (vipLevel)
        {
            case 1:
                return "月卡会员";
            case 2:
                return "季卡会员";
            case 3:
                return "年卡会员";
            default:
                return "会员用户";
        }
    }

    private static final class PlanSpec
    {
        private final String code;
        private final String title;
        private final String description;
        private final int vipLevel;
        private final int durationDays;
        private final BigDecimal price;
        private final String badge;

        private PlanSpec(
            String code,
            String title,
            String description,
            int vipLevel,
            int durationDays,
            BigDecimal price,
            String badge
        )
        {
            this.code = code;
            this.title = title;
            this.description = description;
            this.vipLevel = vipLevel;
            this.durationDays = durationDays;
            this.price = price;
            this.badge = badge;
        }
    }
}
