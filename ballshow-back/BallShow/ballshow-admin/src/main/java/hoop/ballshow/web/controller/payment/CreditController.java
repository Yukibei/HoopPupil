package hoop.ballshow.web.controller.payment;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.payment.domain.BballCreditAccount;
import hoop.ballshow.payment.domain.BballCreditRecord;
import hoop.ballshow.payment.exception.PaymentException;
import hoop.ballshow.payment.mapper.BballCreditRecordMapper;
import hoop.ballshow.payment.service.ICreditService;

/**
 * 积分Controller
 *
 * @author yuki
 */
@RestController
@RequestMapping("/payment/credit")
public class CreditController extends BaseController
{
    @Autowired
    private ICreditService creditService;

    @Autowired
    private BballCreditRecordMapper recordMapper;

    /** 查询当前用户积分余额 */
    @PreAuthorize("@ss.hasPermi('payment:credit:query')")
    @GetMapping("/balance")
    public AjaxResult balance()
    {
        Long userId = SecurityUtils.getUserId();
        BballCreditAccount account = creditService.getAccountByUserId(userId);
        if (account == null) {
            // 返回默认零余额
            account = new BballCreditAccount();
            account.setUserId(userId);
            account.setBalance(0);
            account.setTotalCharge(0);
            account.setTotalUsed(0);
        }
        return success(account);
    }

    /** 积分流水列表（分页） */
    @PreAuthorize("@ss.hasPermi('payment:credit:query')")
    @GetMapping("/records")
    public TableDataInfo records()
    {
        startPage();
        Long userId = SecurityUtils.getUserId();
        List<BballCreditRecord> list = recordMapper.selectByUserId(userId);
        return getDataTable(list);
    }

    /** 赠送积分（管理员操作） */
    @PreAuthorize("@ss.hasRole('admin')")
    @PostMapping("/gift")
    public AjaxResult gift(@RequestParam Long userId, @RequestParam Integer amount,
                           @RequestParam(required = false, defaultValue = "管理员赠送") String remark)
    {
        try {
            creditService.gift(userId, amount, remark);
            return success("赠送成功");
        } catch (PaymentException e) {
            return error(e.getMessage());
        }
    }
}
