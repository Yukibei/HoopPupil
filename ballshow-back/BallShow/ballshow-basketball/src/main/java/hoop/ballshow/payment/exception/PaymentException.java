package hoop.ballshow.payment.exception;

/**
 * 支付业务异常（积分不足/订单异常/支付失败等）
 *
 * @author yuki
 */
public class PaymentException extends RuntimeException
{
    private static final long serialVersionUID = 1L;

    private final int code;

    public static final int INSUFFICIENT_CREDIT = 4001;
    public static final int OPTIMISTIC_LOCK_FAIL = 4002;
    public static final int ORDER_NOT_FOUND = 4003;
    public static final int ORDER_STATUS_INVALID = 4004;
    public static final int ORDER_EXPIRED = 4005;
    public static final int DUPLICATE_REQUEST = 4006;
    public static final int PAY_CHANNEL_ERROR = 4007;

    public PaymentException(int code, String message) {
        super(message);
        this.code = code;
    }

    public int getCode() { return code; }

    public static PaymentException insufficientCredit(int balance, int required) {
        return new PaymentException(INSUFFICIENT_CREDIT,
            String.format("积分不足，当前余额%d，需要%d", balance, required));
    }

    public static PaymentException optimisticLockFail() {
        return new PaymentException(OPTIMISTIC_LOCK_FAIL, "操作冲突，请重试");
    }

    public static PaymentException orderNotFound(String orderNo) {
        return new PaymentException(ORDER_NOT_FOUND, "订单不存在: " + orderNo);
    }

    public static PaymentException orderStatusInvalid(String orderNo, int current, int expected) {
        return new PaymentException(ORDER_STATUS_INVALID,
            String.format("订单%s状态异常，当前%d，期望%d", orderNo, current, expected));
    }

    public static PaymentException duplicateRequest(String bizType, String bizId) {
        return new PaymentException(DUPLICATE_REQUEST,
            String.format("重复请求: %s/%s", bizType, bizId));
    }
}
