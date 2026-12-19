package hoop.ballshow.payment.service;

import java.util.List;
import java.util.Map;

public interface IVipMemberService
{
    Map<String, Object> getVipStatus(Long userId);

    List<Map<String, Object>> listPlans();

    Map<String, Object> subscribe(Long userId, String planCode, String payChannel);
}
