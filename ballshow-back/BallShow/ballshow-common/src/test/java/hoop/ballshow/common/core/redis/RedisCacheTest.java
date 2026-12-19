package hoop.ballshow.common.core.redis;

import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RedisCacheTest
{
    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    @Mock
    private ValueOperations<String, Object> valueOperations;

    private RedisCache redisCache;

    @BeforeEach
    void setUp()
    {
        redisCache = new RedisCache();
        redisCache.redisTemplate = redisTemplate;
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    }

    @Test
    void increment_shouldReturnRedisValue()
    {
        when(valueOperations.increment("counter")).thenReturn(2L);

        long value = redisCache.increment("counter");

        assertEquals(2L, value);
        verify(valueOperations).increment("counter");
    }

    @Test
    void decrement_shouldReturnRedisValue()
    {
        when(valueOperations.decrement("counter")).thenReturn(3L);

        long value = redisCache.decrement("counter");

        assertEquals(3L, value);
        verify(valueOperations).decrement("counter");
    }

    @Test
    void setIfAbsent_shouldDelegateWithTimeout()
    {
        when(valueOperations.setIfAbsent("token", "1", 30, TimeUnit.SECONDS)).thenReturn(Boolean.TRUE);

        boolean acquired = redisCache.setIfAbsent("token", "1", 30, TimeUnit.SECONDS);

        assertTrue(acquired);
        verify(valueOperations).setIfAbsent("token", "1", 30, TimeUnit.SECONDS);
    }
}
