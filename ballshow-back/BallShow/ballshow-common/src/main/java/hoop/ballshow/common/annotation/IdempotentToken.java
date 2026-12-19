package hoop.ballshow.common.annotation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 基于请求头令牌的一次性幂等控制。
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface IdempotentToken
{
    /**
     * 请求头名称。
     */
    String headerName() default "X-Idempotent-Token";

    /**
     * 令牌占用时长，单位秒。
     */
    int expireSeconds() default 30;
}
