package hoop.ballshow.ai.assistant.agent.support;

import java.util.regex.Pattern;

public final class AssistantBusinessIntent
{
    private static final Pattern COMMIT_ACTION = Pattern.compile(
        "发帖|发.{0,3}帖|发布|提交|预约|约球馆|下单|购买|买.{0,8}鞋|卖.{0,8}鞋|筛选|推荐|比较|比价|尺码|预算|品牌|价格|找.{0,5}鞋|挑.{0,5}鞋|支付|删除|保存|创建|确认订单|鉴定.{0,4}鞋|鞋.{0,4}(?:鉴定|真假|真伪)|球馆|球场|开始训练|我要训练|陪我练"
    );

    private AssistantBusinessIntent()
    {
    }

    public static boolean requiresAgent(String message)
    {
        return message != null && COMMIT_ACTION.matcher(message).find();
    }
}
