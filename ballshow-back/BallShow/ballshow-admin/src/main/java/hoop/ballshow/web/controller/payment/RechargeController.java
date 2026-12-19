package hoop.ballshow.web.controller.payment;

import java.util.List;
import java.util.Map;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.client.RestTemplate;

import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.payment.domain.BballRecharge;
import hoop.ballshow.payment.domain.BballRechargeConfig;
import hoop.ballshow.payment.domain.BballPaymentQrcode;
import hoop.ballshow.payment.service.IManualRechargeService;

/**
 * 手动充值 Controller
 *
 * @author ballshow
 */
@RestController
@RequestMapping("/payment/recharge")
public class RechargeController extends BaseController {

    @Autowired
    private IManualRechargeService rechargeService;

    /**
     * 上传文件到服务器
     */
    private String uploadFile(MultipartFile file) {
        try {
            if (file == null || file.isEmpty()) {
                return null;
            }
            // 调用通用上传接口
            RestTemplate restTemplate = new RestTemplate();
            String url = "/common/upload";

            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.setContentType(org.springframework.http.MediaType.MULTIPART_FORM_DATA);

            org.springframework.util.MultiValueMap<String, Object> body = new org.springframework.util.LinkedMultiValueMap<>();
            body.add("file", file.getResource());

            org.springframework.http.HttpEntity<?> requestEntity = new org.springframework.http.HttpEntity<>(body, headers);

            @SuppressWarnings("unchecked")
            AjaxResult result = restTemplate.postForObject(url, requestEntity, AjaxResult.class);

            if (result != null && result.get("url") != null) {
                return result.get("url").toString();
            }
            throw new RuntimeException("上传失败");
        } catch (Exception e) {
            throw new RuntimeException("文件上传失败: " + e.getMessage());
        }
    }

    /**
     * 获取充值档位列表
     */
    @GetMapping("/config")
    public AjaxResult getConfig() {
        List<BballRechargeConfig> configs = rechargeService.getRechargeConfig();
        return success(configs);
    }

    /**
     * 创建充值申请
     */
    @PostMapping("/create")
    public AjaxResult create(@RequestParam Long configId) {
        Long userId = SecurityUtils.getUserId();
        Map<String, Object> result = rechargeService.createRecharge(userId, configId);
        return success(result);
    }

    /**
     * 获取支付信息（收款码）
     */
    @GetMapping("/payinfo")
    public AjaxResult getPaymentInfo(@RequestParam(required = false) Integer amount) {
        Long userId = SecurityUtils.getUserId();
        Map<String, Object> result = rechargeService.getPaymentInfo(userId, amount);
        return success(result);
    }

    /**
     * 确认转账（上传凭证）
     */
    @PostMapping("/confirm")
    public AjaxResult confirmTransfer(
            @RequestParam Long rechargeId,
            @RequestParam(required = false) MultipartFile screenshot,
            @RequestParam String transferTime,
            @RequestParam String payChannel) {

        String screenshotUrl = null;
        if (screenshot != null && !screenshot.isEmpty()) {
            screenshotUrl = uploadFile(screenshot);
        }

        rechargeService.confirmTransfer(rechargeId, screenshotUrl, transferTime, payChannel);
        return success("已提交转账信息，请等待审核");
    }

    /**
     * 获取用户充值记录
     */
    @GetMapping("/list")
    public AjaxResult list() {
        Long userId = SecurityUtils.getUserId();
        List<BballRecharge> list = rechargeService.getUserRecharges(userId);
        return success(list);
    }

    /**
     * 获取充值详情
     */
    @GetMapping("/detail")
    public AjaxResult detail(@RequestParam Long rechargeId) {
        BballRecharge recharge = rechargeService.getRechargeDetail(rechargeId);
        return success(recharge);
    }

    // ========== 管理员接口 ==========

    /**
     * 获取待审核列表
     */
    @PreAuthorize("@ss.hasRole('admin')")
    @GetMapping("/pending")
    public AjaxResult pendingList() {
        List<BballRecharge> list = rechargeService.getPendingRecharges();
        return success(list);
    }

    /**
     * 审核通过
     */
    @PreAuthorize("@ss.hasRole('admin')")
    @PostMapping("/approve")
    public AjaxResult approve(@RequestParam Long rechargeId) {
        Long auditorId = SecurityUtils.getUserId();
        rechargeService.approveRecharge(rechargeId, auditorId);
        return success("审核通过，积分已发放");
    }

    /**
     * 审核拒绝
     */
    @PreAuthorize("@ss.hasRole('admin')")
    @PostMapping("/reject")
    public AjaxResult reject(@RequestParam Long rechargeId, @RequestParam String reason) {
        Long auditorId = SecurityUtils.getUserId();
        rechargeService.rejectRecharge(rechargeId, auditorId, reason);
        return success("已拒绝");
    }

    /**
     * 获取充值统计
     */
    @PreAuthorize("@ss.hasRole('admin')")
    @GetMapping("/statistics")
    public AjaxResult statistics() {
        Map<String, Object> stats = rechargeService.getRechargeStatistics();
        return success(stats);
    }

    /**
     * 获取收款码列表
     */
    @PreAuthorize("@ss.hasRole('admin')")
    @GetMapping("/qrcodes")
    public AjaxResult qrcodes() {
        List<BballPaymentQrcode> list = rechargeService.getPaymentQrcodes();
        return success(list);
    }

    /**
     * 新增收款码
     */
    @PreAuthorize("@ss.hasRole('admin')")
    @PostMapping("/qrcode/add")
    public AjaxResult addQrcode(
            @RequestParam String qrcodeType,
            @RequestParam MultipartFile qrcodeImage,
            @RequestParam(required = false) String qrcodeName,
            @RequestParam(required = false, defaultValue = "0") Integer isDefault) {

        String qrcodeUrl = uploadFile(qrcodeImage);

        BballPaymentQrcode qrcode = new BballPaymentQrcode();
        qrcode.setQrcodeType(qrcodeType);
        qrcode.setQrcodeUrl(qrcodeUrl);
        qrcode.setQrcodeName(qrcodeName);
        qrcode.setStatus(1);
        qrcode.setIsDefault(isDefault);

        rechargeService.addPaymentQrcode(qrcode);
        return success("添加成功");
    }

    /**
     * 删除收款码
     */
    @PreAuthorize("@ss.hasRole('admin')")
    @PostMapping("/qrcode/delete")
    public AjaxResult deleteQrcode(@RequestParam Long qrcodeId) {
        rechargeService.deletePaymentQrcode(qrcodeId);
        return success("删除成功");
    }
}
