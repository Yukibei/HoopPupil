package hoop.ballshow.web.controller.basketball.match;

import hoop.ballshow.basketball.match.service.IBballPlayerStatsService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.lang.reflect.Method;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@ExtendWith(MockitoExtension.class)
class BballPlayerStatsControllerTest
{
    @Mock
    private IBballPlayerStatsService bballPlayerStatsService;

    @InjectMocks
    private BballPlayerStatsController controller;

    @Test
    void shouldExposeLeaderboardEndpoint() throws Exception
    {
        Method method = BballPlayerStatsController.class.getDeclaredMethod("leaderboard", Integer.class);

        GetMapping mapping = method.getAnnotation(GetMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/leaderboard"}, mapping.value());

        RequestParam requestParam = method.getParameters()[0].getAnnotation(RequestParam.class);
        assertNotNull(requestParam);
    }
}
